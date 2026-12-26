import type { MemoryAudit } from '#/modules/audit/adapters/memory-audit'
import type { MemoryQuotas } from '#/modules/quotas/adapters/memory-quotas'
import { blockingResource, withoutService } from '#/modules/quotas/domain/quota'
import { decide, LimitExceeded } from '#/modules/quotas/domain/rules'
import {
	type MemorySandbox,
	signedInName,
} from '#/modules/sandbox/adapters/memory-sandbox'
import { NotFound } from '#/shared/domain/errors'
import type { ProjectId, ServiceName } from '#/shared/domain/identifiers'
import { noResources, type Resources } from '#/shared/domain/resources'
import { type AccessState, withGrant, withoutGrant } from '../domain/access'
import {
	type CreateService,
	NameTaken,
	QuotaExceeded,
} from '../domain/create-service'
import { StorageShrink } from '../domain/resize'
import type { Condition, Database, Service } from '../domain/service'
import type { ServiceDetails } from '../domain/service-details'
import type { ServiceKind } from '../domain/service-kind'
import type { ServicesPort } from '../domain/services.port'
import type { MemoryServiceStore, StoredService } from './memory-service-store'

interface Options {
	readonly sandbox: Pick<MemorySandbox, 'read' | 'respond'>
	readonly store: MemoryServiceStore
	readonly quotas: Pick<MemoryQuotas, 'ofProject' | 'rulesOfProject'>
	readonly audit: Pick<MemoryAudit, 'recordIn'>
}

export function createMemoryServices({
	sandbox,
	store,
	quotas,
	audit,
}: Options): ServicesPort {
	const requireFreeName = (project: ProjectId, name: ServiceName) => {
		if (store.list(project).some((service) => service.name === name))
			throw new NameTaken('service')
		if (
			store.deleted(project).some(({ stored }) => stored.service.name === name)
		)
			throw new NameTaken('deleted-service')
	}
	const requireRule = (
		project: ProjectId,
		{ kind, name }: Pick<Service, 'kind' | 'name'>,
		resources: Resources,
		current: Resources,
	) => {
		const decision = decide(
			quotas.rulesOfProject(project),
			kind,
			resources,
			current,
		)
		if (decision.outcome !== 'over-maximum') return
		const exists = store.list(project).some((service) => service.name === name)
		audit.recordIn(project, {
			action: `${kind}.${exists ? 'resize' : 'create'}`,
			outcome: 'refused',
			reason: 'maximum',
			service: name,
			serviceKind: kind,
			maximum: decision.maximum,
		})
		throw new LimitExceeded()
	}
	const requireRoom = (
		project: ProjectId,
		asked: Pick<Service, 'kind' | 'name'>,
		resources: Resources,
		current = noResources,
	) => {
		const quota = withoutService(quotas.ofProject(project), project, asked.name)
		if (blockingResource(quota, resources, current)) throw new QuotaExceeded()
		requireRule(project, asked, resources, current)
	}

	return {
		list: (project, signal) =>
			sandbox.respond('services.list', () => store.list(project), signal),
		everywhere: (signal) =>
			sandbox.respond('services.everywhere', () => store.everywhere(), signal),
		get: (project, name, signal) =>
			sandbox.respond(
				'services.get',
				() => detailsOf(project, store.get(project, name)),
				signal,
			),
		create: (project, request) =>
			sandbox.respond('services.create', () => {
				requireFreeName(project, request.name)
				requireRoom(project, request, request.resources)

				const service = newService(request)
				store.start(project, {
					service,
					createdBy: signedInName(sandbox),
					backups: [],
					...(typeof request.settings.version === 'string' && {
						version: request.settings.version,
					}),
				})
				audit.recordIn(project, {
					action: `${request.kind}.create`,
					outcome: 'allowed',
					service: request.name,
				})
				return service
			}),
		grantAccess: (project, name, grant) =>
			sandbox.respond('services.grantAccess', () => {
				const { access } = store.get(project, name)
				store.changeAccess(project, name, withGrant(access, grant))
				audit.recordIn(project, {
					action: 'access.grant',
					outcome: 'allowed',
					service: name,
					beneficiary: grant.beneficiary.name,
					role: grant.role,
				})
			}),
		revokeAccess: (project, name, beneficiary) =>
			sandbox.respond('services.revokeAccess', () => {
				const { access } = store.get(project, name)
				store.changeAccess(project, name, withoutGrant(access, beneficiary))
				audit.recordIn(project, {
					action: 'access.revoke',
					outcome: 'allowed',
					service: name,
					beneficiary: beneficiary.name,
				})
			}),
		resize: (project, name, resources) =>
			sandbox.respond('services.resize', () => {
				const stored = store.get(project, name)
				const { service } = stored
				if (resources.storage < service.resources.storage)
					throw new StorageShrink()
				requireRoom(project, service, resources, service.resources)

				store.replace(project, name, {
					...stored,
					service: { ...service, resources },
				})
				audit.recordIn(project, {
					action: `${service.kind}.resize`,
					outcome: 'allowed',
					service: name,
				})
			}),
		restore: (project, source, { name, backupAt }) =>
			sandbox.respond('services.restore', () => {
				const { service, backups, version } = store.get(project, source)
				if (
					service.kind !== 'db' ||
					!backups.some((backup) => backup.getTime() === backupAt.getTime())
				)
					throw new NotFound()
				requireFreeName(project, name)
				requireRoom(project, { kind: 'db', name }, service.resources)

				const copy: Database = {
					kind: 'db',
					name,
					resources: service.resources,
					usage: service.usage,
					conditions: starting,
				}
				store.start(project, {
					service: copy,
					createdBy: signedInName(sandbox),
					backups: [],
					...(version && { version }),
				})
				audit.recordIn(project, {
					action: 'db.restore',
					outcome: 'allowed',
					service: name,
				})
				return copy
			}),
		delete: (project, name) =>
			sandbox.respond('services.delete', () => {
				const { service } = store.get(project, name)
				store.remove(project, name, retainDaysOf(service.kind))
				audit.recordIn(project, {
					action: `${service.kind}.delete`,
					outcome: 'allowed',
					service: name,
				})
			}),
		listDeleted: (project, signal) =>
			sandbox.respond(
				'services.listDeleted',
				() =>
					store.deleted(project).map(({ stored, deletedAt, eraseAt }) => ({
						kind: stored.service.kind,
						name: stored.service.name,
						deletedAt,
						recoverableUntil: eraseAt,
					})),
				signal,
			),
		recover: (project, name) =>
			sandbox.respond('services.recover', () => {
				const { service, createdBy, version, backups } = store.takeDeleted(
					project,
					name,
				)
				const recovered: Service = {
					...service,
					conditions: service.conditions.map((condition) =>
						condition.type === 'Ready' ? notReadyYet : condition,
					),
				}
				store.start(project, {
					service: recovered,
					createdBy,
					backups,
					...(version && { version }),
				})
				audit.recordIn(project, {
					action: `${service.kind}.recover`,
					outcome: 'allowed',
					service: name,
				})
				return recovered
			}),
	}
}

const retainDaysOf = (kind: ServiceKind) => (kind === 'app' ? 0 : 7)

function detailsOf(
	project: ProjectId,
	{
		service,
		createdBy,
		compute,
		version,
		access,
		backups,
		onlineAt,
		accessConfirmedAt,
	}: StoredService,
): ServiceDetails {
	const accessState = accessStateOf(
		version,
		onlineAt === undefined && accessConfirmedAt === undefined,
	)
	return {
		service,
		createdBy,
		access,
		accessState,
		backups,
		retainDays: retainDaysOf(service.kind),
		...(version && { version }),
		...(service.kind === 'db' &&
			accessState === 'confirmed' &&
			access.length > 0 && {
				connection: {
					host: `${service.name}.${project}.db.exemple.fr`,
					port: 5432,
					database: 'app',
					issuer: 'https://identite.exemple.fr/realms/calada',
					clientId: 'psql',
				},
			}),
		...(compute && {
			measured: { ...compute, storage: service.usage.storage },
		}),
	}
}

function accessStateOf(
	version: string | undefined,
	settled: boolean,
): AccessState {
	if (version === '17') return 'inactive'
	return settled ? 'confirmed' : 'unconfirmed'
}

const notReadyYet: Condition = {
	type: 'Ready',
	status: 'False',
	reason: 'Starting',
	message: '',
}

const starting: readonly Condition[] = [
	notReadyYet,
	{ type: 'Accepted', status: 'True', reason: 'WithinLimits', message: '' },
]

const backupDisabled: Condition = {
	type: 'BackedUp',
	status: 'False',
	reason: 'BackupDisabled',
	message: '',
}

function newService({
	kind,
	name,
	resources,
	settings,
}: CreateService): Service {
	const common = {
		name,
		resources,
		usage: { storage: 0 },
		conditions: starting,
	}
	switch (kind) {
		case 'db':
			return {
				...common,
				kind,
				conditions: settings.backup ? starting : [...starting, backupDisabled],
			}
		case 'storage':
			return { ...common, kind, fileCount: 0 }
		case 'app':
			return {
				...common,
				kind,
				...(settings.access === 'public' && {
					publicHost: `${name}.exemple.fr`,
				}),
			}
	}
}
