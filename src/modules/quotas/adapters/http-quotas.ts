import * as v from 'valibot'
import {
	type ServiceKind,
	serviceKinds,
} from '#/modules/services/domain/service-kind'
import { ApiFailure, type HttpClient } from '#/shared/adapters/http-client'
import { NotFound, Unavailable } from '#/shared/domain/errors'
import {
	organizationId,
	projectId,
	serviceName,
	type TeamId,
	teamId,
} from '#/shared/domain/identifiers'
import {
	parseBytes,
	parseCpu,
	parseResources,
	type Resources,
} from '#/shared/domain/resources'
import { LimitRefused, type Quota } from '../domain/quota'
import type { QuotasPort } from '../domain/quotas.port'
import type { Maximum, ServiceRule } from '../domain/rules'

const identifierSchema = v.pipe(
	v.string(),
	v.regex(/^[a-z0-9]([-a-z0-9]{0,61}[a-z0-9])?$/),
)

const cpuSchema = v.pipe(v.string(), v.regex(/^(\d+m|\d+(\.\d{1,3})?)$/))

const bytesSchema = v.pipe(v.string(), v.regex(/^(0|[1-9]\d*(Mi|Gi|Ti))$/))

const resourcesSchema = v.pipe(
	v.object({ cpu: cpuSchema, memory: bytesSchema, storage: bytesSchema }),
	v.transform(parseResources),
)

const namedSchema = v.object({ id: identifierSchema, name: v.string() })

const quotaEntries = {
	team: namedSchema,
	limit: resourcesSchema,
	used: resourcesSchema,
	consumers: v.array(
		v.object({
			project: identifierSchema,
			kind: v.string(),
			name: identifierSchema,
			deleted: v.boolean(),
			resources: resourcesSchema,
		}),
	),
}

const quotaSchema = v.object(quotaEntries)

const quotasSchema = v.object({ items: v.array(quotaSchema) })

const organizationQuotaSchema = v.object({
	organization: namedSchema,
	limit: resourcesSchema,
	given: resourcesSchema,
	teams: v.array(
		v.object({
			team: namedSchema,
			limit: resourcesSchema,
			used: resourcesSchema,
			services: v.pipe(v.number(), v.integer(), v.minValue(0)),
		}),
	),
})

const organizationQuotasSchema = v.object({
	items: v.array(organizationQuotaSchema),
})

const maximumSchema = v.union([
	v.pipe(
		v.object({
			memory: bytesSchema,
			cpu: v.optional(v.never()),
			storage: v.optional(v.never()),
		}),
		v.transform(
			({ memory }): Maximum => ({
				resource: 'memory',
				amount: parseBytes(memory),
			}),
		),
	),
	v.pipe(
		v.object({
			cpu: cpuSchema,
			memory: v.optional(v.never()),
			storage: v.optional(v.never()),
		}),
		v.transform(
			({ cpu }): Maximum => ({ resource: 'cpu', amount: parseCpu(cpu) }),
		),
	),
	v.pipe(
		v.object({
			storage: bytesSchema,
			cpu: v.optional(v.never()),
			memory: v.optional(v.never()),
		}),
		v.transform(
			({ storage }): Maximum => ({
				resource: 'storage',
				amount: parseBytes(storage),
			}),
		),
	),
])

const wireKinds = {
	db: 'database',
	storage: 'storage',
	app: 'app',
} as const satisfies Record<ServiceKind, string>

const ruleSchema = v.object({
	kind: v.picklist(Object.values(wireKinds)),
	mode: v.picklist(['free', 'limited']),
	maximum: maximumSchema,
})

const unknownRuleSchema = v.pipe(
	v.object({
		kind: v.pipe(v.string(), v.notValues(Object.values(wireKinds))),
	}),
	v.transform(() => undefined),
)

const rulesSchema = v.object({
	items: v.array(v.union([ruleSchema, unknownRuleSchema])),
})

const belowUsageSchema = v.object({ used: resourcesSchema })

const beyondFreeSchema = v.object({
	capacity: v.object({
		available: resourcesSchema,
		requested: resourcesSchema,
		missing: resourcesSchema,
	}),
})

function toQuota({
	limit,
	used,
	consumers,
}: v.InferOutput<typeof quotaSchema>): Quota {
	return {
		limit,
		used,
		consumers: consumers.map(({ project, name, deleted, resources }) => ({
			project: projectId(project),
			service: serviceName(name),
			deleted,
			resources,
		})),
	}
}

function toRules({
	kind,
	mode,
	maximum,
}: v.InferOutput<typeof ruleSchema>): ServiceRule[] {
	const subject = serviceKinds.find((known) => wireKinds[known] === kind)
	return subject ? [{ subject, mode, maximum }] : []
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

function translated(error: unknown): never {
	if (!(error instanceof ApiFailure)) throw error
	switch (error.code) {
		case 'limit_below_usage': {
			const details = v.safeParse(belowUsageSchema, error.details)
			if (!details.success) throw error
			throw new LimitRefused({
				problem: 'below-usage',
				used: details.output.used,
			})
		}
		case 'capacity_exceeded': {
			const details = v.safeParse(beyondFreeSchema, error.details)
			if (!details.success) throw error
			throw new LimitRefused({
				problem: 'beyond-free',
				...details.output.capacity,
			})
		}
		default:
			throw error
	}
}

const teamPath = (team: TeamId) => `/teams/${team}`

export function createHttpQuotas({ http }: { http: HttpClient }): QuotasPort {
	const get = <T>(
		path: string,
		schema: v.GenericSchema<unknown, T>,
		signal?: AbortSignal,
	) => http.request({ path, schema, ...(signal && { signal }) })

	const quota = async (team: TeamId, signal?: AbortSignal) =>
		toQuota(await get(`${teamPath(team)}/quota`, quotaSchema, signal))

	const setQuota = (path: string, limit: Resources) =>
		http
			.send({ method: 'PUT', path, body: { limit: quantitiesOf(limit) } })
			.catch(translated)

	return {
		get: quota,
		async ofOrganization(organization, signal) {
			const found = await get(
				`/organizations/${organization}/quota`,
				organizationQuotaSchema,
				signal,
			)
			return {
				organization: organizationId(found.organization.id),
				limit: found.limit,
				teams: await Promise.all(
					found.teams.map(async ({ team, limit, used, services }) => {
						const id = teamId(team.id)
						const counted = {
							limit,
							used,
							consumers: [],
							hiddenServices: services,
						}
						return {
							team: id,
							quota: await quota(id, signal).catch((error: unknown) => {
								if (error instanceof NotFound) return counted
								throw error
							}),
						}
					}),
				),
			}
		},
		async everyOrganization(signal) {
			const [organizations, quotas] = await Promise.all([
				get('/organization-quotas', organizationQuotasSchema, signal),
				get('/quotas', quotasSchema, signal),
			])
			const byTeam = new Map(
				quotas.items.map((item) => [item.team.id, toQuota(item)]),
			)
			return organizations.items.map(({ organization, limit, teams }) => ({
				organization: organizationId(organization.id),
				limit,
				teams: teams.map(({ team }) => {
					const found = byTeam.get(team.id)
					if (!found) throw new Unavailable()
					return { team: teamId(team.id), quota: found }
				}),
			}))
		},
		setLimit: (team, limit) => setQuota(`${teamPath(team)}/quota`, limit),
		setOrganizationLimit: (organization, limit) =>
			setQuota(`/organizations/${organization}/quota`, limit),
		async rules(team, signal) {
			const { items } = await get(
				`${teamPath(team)}/rules`,
				rulesSchema,
				signal,
			)
			return items.flatMap((item) => (item ? toRules(item) : []))
		},
		setRule: (team, subject, mode) =>
			http.send({
				method: 'PUT',
				path: `${teamPath(team)}/rules/${wireKinds[subject]}`,
				body: { mode },
			}),
	}
}
