import type { MemoryAudit } from '#/modules/audit/adapters/memory-audit'
import type { MemoryQuotas } from '#/modules/quotas/adapters/memory-quotas'
import { blockingResource } from '#/modules/quotas/domain/quota'
import type { MemorySandbox } from '#/modules/sandbox/adapters/memory-sandbox'
import {
	type CreateService,
	NameTaken,
	QuotaExceeded,
} from '../domain/create-service'
import type { Condition, Service } from '../domain/service'
import type { ServicesPort } from '../domain/services.port'
import type { MemoryServiceStore } from './memory-service-store'

interface Options {
	readonly sandbox: Pick<MemorySandbox, 'respond'>
	readonly store: MemoryServiceStore
	readonly quotas: Pick<MemoryQuotas, 'ofProject'>
	readonly audit: Pick<MemoryAudit, 'record'>
}

export function createMemoryServices({
	sandbox,
	store,
	quotas,
	audit,
}: Options): ServicesPort {
	return {
		list: (project, signal) =>
			sandbox.respond('services.list', () => store.list(project), signal),
		create: (project, request) =>
			sandbox.respond('services.create', () => {
				if (store.list(project).some(({ name }) => name === request.name))
					throw new NameTaken()
				if (blockingResource(quotas.ofProject(project), request.resources))
					throw new QuotaExceeded()

				const service = newService(request)
				store.start(project, service)
				audit.record(project, {
					action: `${request.kind}.create`,
					service: request.name,
				})
				return service
			}),
	}
}

const starting: readonly Condition[] = [
	{ type: 'Ready', status: 'False', reason: 'Starting', message: '' },
	{ type: 'Accepted', status: 'True', reason: 'WithinLimits', message: '' },
]

const backupDisabled: Condition = {
	type: 'BackedUp',
	status: 'False',
	reason: 'BackupDisabled',
	message: '',
}

function newService({ kind, name, resources, settings }: CreateService) {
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
			} satisfies Service
		case 'storage':
			return { ...common, kind, fileCount: 0 } satisfies Service
		case 'app':
			return {
				...common,
				kind,
				...(settings.access === 'public' && {
					publicHost: `${name}.exemple.fr`,
				}),
			} satisfies Service
	}
}
