import * as v from 'valibot'
import { ApiFailure, type HttpClient } from '#/shared/adapters/http-client'
import { NotFound, Unavailable } from '#/shared/domain/errors'
import {
	type ProjectId,
	projectId,
	type ServiceName,
	serviceName,
} from '#/shared/domain/identifiers'
import {
	parseBytes,
	parseCpu,
	parseResources,
	type Resources,
} from '#/shared/domain/resources'
import {
	type AccessState,
	accessRoles,
	type Beneficiary,
	type Grant,
} from '../domain/access'
import {
	type CreateService,
	NameTaken,
	QuotaExceeded,
} from '../domain/create-service'
import type { DeletedService } from '../domain/deleted-service'
import { StorageShrink } from '../domain/resize'
import type { Condition, Database } from '../domain/service'
import type { ServiceDetails } from '../domain/service-details'
import type { ServicesPort } from '../domain/services.port'
import { texts } from '../texts'

const beneficiaryKinds = {
	application: 'Application',
	member: 'User',
} as const satisfies Record<Beneficiary['kind'], string>

const identifierSchema = v.pipe(
	v.string(),
	v.regex(/^[a-z0-9]([-a-z0-9]{0,61}[a-z0-9])?$/),
)

const momentSchema = v.pipe(
	v.string(),
	v.regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/),
	v.transform((moment) => new Date(moment)),
)

const cpuSchema = v.pipe(v.string(), v.regex(/^(\d+m|\d+(\.\d{1,3})?)$/))

const bytesSchema = v.pipe(v.string(), v.regex(/^(0|[1-9]\d*(Mi|Gi|Ti))$/))

const resourcesSchema = v.pipe(
	v.object({ cpu: cpuSchema, memory: bytesSchema, storage: bytesSchema }),
	v.transform(parseResources),
)

const usageSchema = v.object({
	cpu: v.nullable(cpuSchema),
	memory: v.nullable(bytesSchema),
	storage: v.nullable(bytesSchema),
})

const databaseEntries = {
	kind: v.literal('database'),
	project: identifierSchema,
	name: identifierSchema,
	version: v.string(),
	resources: resourcesSchema,
	usage: v.nullable(usageSchema),
	availability: v.string(),
	lastRequest: v.object({ state: v.string(), reason: v.nullable(v.string()) }),
	backup: v.object({
		state: v.string(),
		lastBackupAt: v.nullable(momentSchema),
	}),
}

const databaseSchema = v.object(databaseEntries)

const detailsSchema = v.object({
	...databaseEntries,
	createdBy: v.nullable(v.object({ name: v.string() })),
	connection: v.nullable(
		v.object({
			host: v.string(),
			port: v.number(),
			database: v.string(),
			issuer: v.string(),
			clientId: v.string(),
		}),
	),
	access: v.object({
		state: v.string(),
		items: v.array(
			v.object({
				kind: v.string(),
				id: v.string(),
				name: v.string(),
				role: v.string(),
			}),
		),
	}),
	backups: v.array(momentSchema),
	retainDays: v.number(),
})

const deletedSchema = v.object({
	kind: v.literal('database'),
	name: identifierSchema,
	deletedAt: momentSchema,
	recoverableUntil: v.nullable(momentSchema),
})

const unknownKindSchema = v.pipe(
	v.object({ kind: v.pipe(v.string(), v.notValue('database')) }),
	v.transform(() => undefined),
)

const servicesSchema = v.object({
	items: v.array(v.union([databaseSchema, unknownKindSchema])),
})

const deletedListSchema = v.object({
	items: v.array(v.union([deletedSchema, unknownKindSchema])),
})

const takenSchema = v.object({
	takenBy: v.picklist(['service', 'deleted_service']),
})

type DatabaseBody = v.InferOutput<typeof databaseSchema>
type DetailsBody = v.InferOutput<typeof detailsSchema>

interface SettingsBody {
	readonly [field: string]: unknown
}

function readyCondition(availability: string): Condition {
	const ready = { type: 'Ready' } as const
	switch (availability) {
		case 'online':
			return { ...ready, status: 'True', reason: 'Running', message: '' }
		case 'starting':
			return { ...ready, status: 'False', reason: 'Starting', message: '' }
		case 'failed':
			return {
				...ready,
				status: 'False',
				reason: 'Failed',
				message: texts.failedState,
			}
		default:
			return { ...ready, status: 'Unknown', reason: 'Unknown', message: '' }
	}
}

function acceptedCondition({
	state,
	reason,
}: DatabaseBody['lastRequest']): Condition {
	const accepted = { type: 'Accepted' } as const
	switch (state) {
		case 'applied':
			return { ...accepted, status: 'True', reason: 'Applied', message: '' }
		case 'refused':
			return {
				...accepted,
				status: 'False',
				reason: reason ?? 'refused_by_platform',
				message: texts.refusals[reason ?? ''] ?? texts.refusedByPlatform,
			}
		default:
			return { ...accepted, status: 'Unknown', reason: state, message: '' }
	}
}

function backedUpCondition({ state }: DatabaseBody['backup']): Condition {
	return {
		type: 'BackedUp',
		status: state === 'confirmed' ? 'True' : 'False',
		reason: state,
		message: '',
	}
}

function toDatabase({
	name,
	resources,
	usage,
	availability,
	lastRequest,
	backup,
}: DatabaseBody): Database {
	const { state, lastBackupAt } = backup
	return {
		kind: 'db',
		name: serviceName(name),
		resources,
		usage: { storage: parseBytes(usage?.storage ?? '0') },
		conditions: [
			readyCondition(availability),
			acceptedCondition(lastRequest),
			backedUpCondition(backup),
		],
		...(state === 'confirmed' && lastBackupAt && { lastBackupAt }),
	}
}

function toGrants({
	kind,
	id,
	name,
	role,
}: DetailsBody['access']['items'][number]): Grant[] {
	const domainKind = (['application', 'member'] as const).find(
		(candidate) => beneficiaryKinds[candidate] === kind,
	)
	const domainRole = accessRoles.find((candidate) => candidate === role)
	return domainKind && domainRole
		? [{ beneficiary: { kind: domainKind, id, name }, role: domainRole }]
		: []
}

/** Until the platform has seen the last request, its answer is about the list before. */
function toAccessState({ access, lastRequest }: DetailsBody): AccessState {
	if (access.state === 'inactive') return 'inactive'
	return access.state === 'confirmed' && lastRequest.state !== 'pending'
		? 'confirmed'
		: 'unconfirmed'
}

function toMeasured(usage: DetailsBody['usage']): Resources | undefined {
	if (!usage) return undefined
	const { cpu, memory, storage } = usage
	return cpu !== null && memory !== null && storage !== null
		? {
				cpu: parseCpu(cpu),
				memory: parseBytes(memory),
				storage: parseBytes(storage),
			}
		: undefined
}

function toDetails(body: DetailsBody): ServiceDetails {
	const measured = toMeasured(body.usage)
	return {
		service: toDatabase(body),
		createdBy: body.createdBy?.name ?? texts.unknownAuthor,
		access: body.access.items.flatMap(toGrants),
		accessState: toAccessState(body),
		backups: body.backups.toSorted((a, b) => a.getTime() - b.getTime()),
		version: body.version,
		retainDays: body.retainDays,
		...(measured && { measured }),
		...(body.connection && { connection: body.connection }),
	}
}

function toDeleted({
	name,
	deletedAt,
	recoverableUntil,
}: v.InferOutput<typeof deletedSchema>): DeletedService {
	return {
		kind: 'db',
		name: serviceName(name),
		deletedAt,
		...(recoverableUntil && { recoverableUntil }),
	}
}

function bytesQuantity(mebibytes: number): string {
	if (mebibytes === 0) return '0'
	if (mebibytes % (1024 * 1024) === 0) return `${mebibytes / (1024 * 1024)}Ti`
	return mebibytes % 1024 === 0 ? `${mebibytes / 1024}Gi` : `${mebibytes}Mi`
}

function quantitiesOf({ cpu, memory, storage }: Resources) {
	return {
		cpu: cpu % 1000 === 0 ? `${cpu / 1000}` : `${cpu}m`,
		memory: bytesQuantity(memory),
		storage: bytesQuantity(storage),
	}
}

function withValue(
	body: SettingsBody,
	[field = '', ...rest]: readonly string[],
	value: string | boolean,
): SettingsBody {
	const child = body[field]
	return {
		...body,
		[field]:
			rest.length === 0
				? value
				: withValue(typeof child === 'object' ? { ...child } : {}, rest, value),
	}
}

function settingsBody(settings: CreateService['settings']): SettingsBody {
	const { version } = settings
	return Object.entries(settings)
		.filter(([path]) => path.startsWith('/'))
		.reduce<SettingsBody>(
			(body, [path, value]) => withValue(body, path.slice(1).split('/'), value),
			version === undefined ? {} : { version },
		)
}

function translated(error: unknown): never {
	if (!(error instanceof ApiFailure)) throw error
	switch (error.code) {
		case 'quota_exceeded':
			throw new QuotaExceeded()
		case 'storage_shrink':
			throw new StorageShrink()
		case 'name_taken': {
			const details = v.safeParse(takenSchema, error.details)
			if (!details.success) throw error
			throw new NameTaken(
				details.output.takenBy === 'service' ? 'service' : 'deleted-service',
			)
		}
		default:
			throw error
	}
}

const servicesPath = (project: ProjectId) => `/projects/${project}/services`

const servicePath = (project: ProjectId, name: ServiceName) =>
	`${servicesPath(project)}/${name}`

const accessPath = (
	project: ProjectId,
	name: ServiceName,
	{ kind, id }: Beneficiary,
) =>
	`${servicePath(project, name)}/access/${beneficiaryKinds[kind]}/${encodeURIComponent(id)}`

export function createHttpServices({
	http,
}: {
	http: HttpClient
}): ServicesPort {
	const get = <T>(
		path: string,
		schema: v.GenericSchema<unknown, T>,
		signal?: AbortSignal,
	) => http.request({ path, schema, ...(signal && { signal }) })

	const details = async (
		project: ProjectId,
		name: ServiceName,
		signal?: AbortSignal,
	) => {
		const body = await get(
			servicePath(project, name),
			v.union([detailsSchema, unknownKindSchema]),
			signal,
		)
		if (!body) throw new NotFound()
		return toDetails(body)
	}

	const post = async (path: string, body?: unknown) =>
		toDatabase(
			await http
				.request({ method: 'POST', path, body, schema: detailsSchema })
				.catch(translated),
		)

	return {
		async list(project, signal) {
			const { items } = await get(servicesPath(project), servicesSchema, signal)
			return items.flatMap((item) => (item ? [toDatabase(item)] : []))
		},
		async everywhere(signal) {
			const { items } = await get('/services', servicesSchema, signal)
			return items.flatMap((item) =>
				item
					? [{ project: projectId(item.project), service: toDatabase(item) }]
					: [],
			)
		},
		get: details,
		async create(project, { kind, name, resources, settings }) {
			if (kind !== 'db') throw new Unavailable()
			return post(servicesPath(project), {
				...settingsBody(settings),
				kind: 'database',
				name,
				resources: quantitiesOf(resources),
			})
		},
		grantAccess: (project, name, { beneficiary, role }) =>
			http
				.send({
					method: 'PUT',
					path: accessPath(project, name, beneficiary),
					body: { role },
				})
				.catch(translated),
		revokeAccess: (project, name, beneficiary) =>
			http
				.send({
					method: 'DELETE',
					path: accessPath(project, name, beneficiary),
				})
				.catch(translated),
		resize: (project, name, resources) =>
			http
				.send({
					method: 'PATCH',
					path: servicePath(project, name),
					body: { resources: quantitiesOf(resources) },
				})
				.catch(translated),
		async restore(project, source, { name, backupAt }) {
			const { service, version, backups } = await details(project, source)
			if (!backups.some((backup) => backup.getTime() === backupAt.getTime()))
				throw new NotFound()
			return post(servicesPath(project), {
				kind: 'database',
				name,
				version,
				resources: quantitiesOf(service.resources),
				restoreFrom: { name: source, at: backupAt.toISOString() },
			})
		},
		delete: (project, name) =>
			http
				.send({ method: 'DELETE', path: servicePath(project, name) })
				.catch(translated),
		async listDeleted(project, signal) {
			const { items } = await get(
				`/projects/${project}/deleted-services`,
				deletedListSchema,
				signal,
			)
			return items.flatMap((item) => (item ? [toDeleted(item)] : []))
		},
		recover: (project, name) =>
			post(`/projects/${project}/deleted-services/${name}/recover`),
	}
}
