import * as v from 'valibot'
import { organizationRoles } from '#/modules/organizations/domain/organization'
import type { Maximum } from '#/modules/quotas/domain/rules'
import { accessRoles } from '#/modules/services/domain/access'
import { memberRoles } from '#/modules/teams/domain/team'
import type { HttpClient } from '#/shared/adapters/http-client'
import {
	type OrganizationId,
	organizationId,
	type ProjectId,
	serviceName,
	slugOf,
} from '#/shared/domain/identifiers'
import { parseBytes, parseCpu } from '#/shared/domain/resources'
import type { AuditFilter, AuditPort, AuditScope } from '../domain/audit.port'
import {
	type AuditEntry,
	refusalReasonOfCode,
	severities,
} from '../domain/audit-entry'
import {
	type AuditQuery,
	comparable,
	type QueryField,
	queryFields,
	severityWords,
} from '../domain/audit-query'
import {
	type AuditSummary,
	type FacetField,
	facetFields,
	facetValues,
	type SeverityCount,
	startingTally,
	type Tally,
} from '../domain/audit-search'
import { type Period, rangeOf } from '../domain/period'

const pageSize = 100
const largestPage = 500
const latestSize = 5
const timelineParts = 48
const pollDelay = 5_000

const filterable: readonly QueryField[] = queryFields.filter(
	(field) => field !== 'category',
)

const outcomes = {
	info: 'allowed',
	attention: 'refused',
	error: 'failed',
} as const

const contractActions = [
	'service.create',
	'service.restore',
	'service.update',
	'service.delete',
	'service.recover',
	'access.grant',
	'access.revoke',
	'project.create',
	'organization.create',
	'organization.update',
	'organization.delete',
	'organization_member.set',
	'organization_member.remove',
	'organization_quota.update',
	'team.create',
	'team.delete',
	'member.set',
	'member.remove',
	'quota.update',
	'rule.update',
]

const databaseActions = {
	'service.create': 'db.create',
	'service.restore': 'db.restore',
	'service.delete': 'db.delete',
	'service.recover': 'db.recover',
} as const

const identifierSchema = v.pipe(
	v.string(),
	v.regex(/^[a-z0-9]([-a-z0-9]{0,61}[a-z0-9])?$/),
)

const momentSchema = v.pipe(
	v.string(),
	v.regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/),
	v.transform((moment) => new Date(moment)),
)

const refSchema = v.object({ id: v.string(), name: v.string() })

const outcomeSchema = v.picklist(['allowed', 'refused', 'failed'])

const changedValueSchema = v.nullable(
	v.union([v.string(), v.number(), v.boolean()]),
)

const entrySchema = v.object({
	id: v.string(),
	at: momentSchema,
	actor: refSchema,
	action: v.string(),
	outcome: outcomeSchema,
	organization: v.nullable(
		v.object({ id: identifierSchema, name: v.string() }),
	),
	team: v.nullable(refSchema),
	project: v.nullable(refSchema),
	service: v.nullable(v.object({ kind: v.string(), name: identifierSchema })),
	beneficiary: v.nullable(refSchema),
	member: v.nullable(refSchema),
	changes: v.array(
		v.object({
			path: v.string(),
			before: changedValueSchema,
			after: changedValueSchema,
		}),
	),
	error: v.nullable(
		v.object({
			code: v.string(),
			details: v.object({ maximum: v.optional(v.unknown()) }),
		}),
	),
})

type EntryBody = v.InferOutput<typeof entrySchema>

const maximumSchema = v.union([
	v.pipe(
		v.strictObject({ memory: v.pipe(v.string(), v.regex(/^\d+(Mi|Gi|Ti)$/)) }),
		v.transform(
			({ memory }): Maximum => ({
				resource: 'memory',
				amount: parseBytes(memory),
			}),
		),
	),
	v.pipe(
		v.strictObject({ storage: v.pipe(v.string(), v.regex(/^\d+(Mi|Gi|Ti)$/)) }),
		v.transform(
			({ storage }): Maximum => ({
				resource: 'storage',
				amount: parseBytes(storage),
			}),
		),
	),
	v.pipe(
		v.strictObject({
			cpu: v.pipe(v.string(), v.regex(/^(\d+m|\d+(\.\d{1,3})?)$/)),
		}),
		v.transform(
			({ cpu }): Maximum => ({ resource: 'cpu', amount: parseCpu(cpu) }),
		),
	),
])

function envelopeOf({ id, at, actor, organization, team }: EntryBody) {
	return {
		id,
		at,
		actor: { name: actor.name },
		...(organization && {
			organization: {
				id: organizationId(organization.id),
				name: organization.name,
			},
		}),
		...(team && { team: team.name }),
	}
}

function changeOf({ changes }: EntryBody, path: string) {
	return changes.find((change) => change.path === path)
}

function roleChange<Role extends string>(
	body: EntryBody,
	roles: readonly Role[],
) {
	const change = changeOf(body, '/role')
	const role = roles.find((candidate) => candidate === change?.after)
	const previousRole = roles.find((candidate) => candidate === change?.before)
	if (!role || (change?.before !== null && !previousRole)) return undefined
	return { role, ...(previousRole && { previousRole }) }
}

function refusedEntry(body: EntryBody): AuditEntry | undefined {
	const { action, service, error } = body
	if (action !== 'service.create' || service?.kind !== 'database') return
	if (error?.code !== 'maximum_exceeded') return
	const maximum = v.safeParse(maximumSchema, error.details.maximum)
	if (!maximum.success) return
	return {
		...envelopeOf(body),
		action: 'db.create',
		outcome: 'refused',
		reason: 'maximum',
		service: serviceName(service.name),
		serviceKind: 'db',
		maximum: maximum.output,
	}
}

function allowedEntry(body: EntryBody): AuditEntry | undefined {
	const envelope = { ...envelopeOf(body), outcome: 'allowed' } as const
	const { action, team, member, beneficiary, organization } = body
	const service =
		body.service?.kind === 'database'
			? serviceName(body.service.name)
			: undefined
	switch (action) {
		case 'service.create':
		case 'service.restore':
		case 'service.delete':
		case 'service.recover':
			return (
				service && { ...envelope, action: databaseActions[action], service }
			)
		case 'access.grant': {
			const granted = roleChange(body, accessRoles)
			return service && beneficiary && granted
				? {
						...envelope,
						action,
						service,
						beneficiary: beneficiary.name,
						role: granted.role,
					}
				: undefined
		}
		case 'access.revoke':
			return service && beneficiary
				? { ...envelope, action, service, beneficiary: beneficiary.name }
				: undefined
		case 'team.create':
		case 'team.delete':
		case 'quota.update':
		case 'rule.update':
			return team ? { ...envelope, action, team: team.name } : undefined
		case 'member.set': {
			const roles = roleChange(body, memberRoles)
			return team && member && roles
				? {
						...envelope,
						action,
						team: team.name,
						member: member.name,
						...roles,
					}
				: undefined
		}
		case 'member.remove':
			return team && member
				? { ...envelope, action, team: team.name, member: member.name }
				: undefined
	}
	if (!organization) return
	const about = {
		...envelope,
		organization: {
			id: organizationId(organization.id),
			name: organization.name,
		},
	}
	switch (action) {
		case 'organization.create':
		case 'organization.delete':
		case 'organization_quota.update':
			return { ...about, action }
		case 'organization.update': {
			const previousName = changeOf(body, '/name')?.before
			return typeof previousName === 'string'
				? { ...about, action, previousName }
				: undefined
		}
		case 'organization_member.set': {
			const roles = roleChange(body, organizationRoles)
			return member && roles
				? { ...about, action, member: member.name, ...roles }
				: undefined
		}
		case 'organization_member.remove':
			return member ? { ...about, action, member: member.name } : undefined
		default:
			return
	}
}

function otherEntry(body: EntryBody): AuditEntry {
	const { action, outcome, error, service, project, team, organization } = body
	const resource =
		service?.name ?? project?.name ?? team?.name ?? organization?.name
	return {
		...envelopeOf(body),
		action: 'other',
		contractAction: action,
		outcome,
		...(error && { errorCode: error.code }),
		...(resource && { resource }),
	}
}

function toEntry(body: EntryBody): AuditEntry {
	const typed =
		body.outcome === 'allowed'
			? allowedEntry(body)
			: body.outcome === 'refused'
				? refusedEntry(body)
				: undefined
	return typed ?? otherEntry(body)
}

const pageSchema = v.object({
	items: v.array(v.pipe(entrySchema, v.transform(toEntry))),
	nextCursor: v.nullable(v.string()),
})

const countSchema = v.pipe(v.number(), v.integer(), v.minValue(0))

const outcomeCountSchema = v.object({
	allowed: countSchema,
	refused: countSchema,
	failed: countSchema,
})

const facetSchema = v.array(
	v.object({
		value: v.string(),
		name: v.nullable(v.string()),
		count: countSchema,
	}),
)

const summarySchema = v.object({
	from: momentSchema,
	to: momentSchema,
	total: outcomeCountSchema,
	timeline: v.array(outcomeCountSchema),
	facets: v.object({
		outcome: facetSchema,
		error: facetSchema,
		action: facetSchema,
		organization: facetSchema,
		team: facetSchema,
		actor: facetSchema,
		resource: facetSchema,
	}),
})

type SummaryBody = v.InferOutput<typeof summarySchema>

function severityCountOf({
	allowed,
	refused,
	failed,
}: v.InferOutput<typeof outcomeCountSchema>): SeverityCount {
	return { info: allowed, attention: refused, error: failed }
}

function contractActionsOf(value: string): readonly string[] {
	const wanted = comparable(value)
	const consoleName = Object.entries(databaseActions).find(
		([, name]) => name === wanted,
	)
	const found = consoleName?.[0] ?? wanted
	return contractActions.filter((action) => action === found)
}

function parametersOf(
	field: QueryField,
	value: string,
): readonly [string, string][] {
	switch (field) {
		case 'severity':
			return severities
				.filter(
					(severity) =>
						comparable(severityWords[severity]) === comparable(value),
				)
				.map((severity) => ['outcome', outcomes[severity]])
		case 'action':
			return contractActionsOf(value).map((action) => ['action', action])
		case 'category':
			return []
		default:
			return [[field, value]]
	}
}

function conditionsOf({
	query,
	organization,
}: AuditScope): URLSearchParams | undefined {
	const conditions = new URLSearchParams()
	for (const field of queryFields) {
		const values = query.filters
			.filter((filter) => filter.field === field)
			.map(({ value }) => value)
		if (values.length === 0) continue
		if (field === 'organization' && organization) {
			if (values.some((value) => slugOf(value) === organization)) continue
			return undefined
		}
		const parameters = values.flatMap((value) => parametersOf(field, value))
		if (parameters.length === 0) return undefined
		for (const [name, value] of parameters) conditions.append(name, value)
	}
	if (query.words.length > 0)
		conditions.set('search', query.words.join(' ').slice(0, 200))
	return conditions
}

const pathOf = (
	organization: OrganizationId | undefined,
	leaf: 'audit-log' | 'audit-log-summary',
) => (organization ? `/organizations/${organization}/${leaf}` : `/${leaf}`)

function withParameters(
	parameters: URLSearchParams,
	added: Readonly<Record<string, string>>,
): URLSearchParams {
	const result = new URLSearchParams(parameters)
	for (const [name, value] of Object.entries(added)) result.set(name, value)
	return result
}

interface ReadPage {
	readonly entries: readonly AuditEntry[]
	readonly next: URLSearchParams | undefined
}

function tallyOf(field: FacetField, facets: SummaryBody['facets']): Tally {
	const tally = startingTally(field)
	const found =
		field === 'severity'
			? facets.outcome.map(({ value, count }) => ({
					label: severities
						.filter((severity) => outcomes[severity] === value)
						.map((severity) => severityWords[severity])[0],
					count,
				}))
			: field === 'category'
				? []
				: facets[field].map(({ value, name, count }) => ({
						label: name ?? value,
						count,
					}))
	for (const { label, count } of found) {
		if (label === undefined) continue
		const key = comparable(label)
		const known = tally.get(key)
		if (known) known.count += count
		else tally.set(key, { value: label, count })
	}
	return tally
}

function facetsOf(
	query: AuditQuery,
	tally: (field: FacetField) => Tally,
): AuditSummary['facets'] {
	return facetFields
		.filter((field) => filterable.includes(field))
		.map((field) => ({
			field,
			values: facetValues(field, tally(field), query),
		}))
}

function emptySummary({ query, period }: AuditFilter, now: Date): AuditSummary {
	const none = { info: 0, attention: 0, error: 0 }
	return {
		...rangeOf(period, now),
		total: 0,
		severities: none,
		timeline: Array.from({ length: timelineParts }, () => none),
		facets: facetsOf(query, startingTally),
	}
}

function scheduleEvery(task: () => void, delay: number): () => void {
	const timer = setInterval(task, delay)
	return () => clearInterval(timer)
}

export function createHttpAudit({
	http,
	now = () => new Date(),
	schedule = scheduleEvery,
}: {
	http: HttpClient
	now?: () => Date
	schedule?: (task: () => void, delay: number) => () => void
}): AuditPort {
	const resumptions = new Map<string, string>()

	const get = <T>(
		path: string,
		parameters: URLSearchParams,
		schema: v.GenericSchema<unknown, T>,
		signal?: AbortSignal,
	) =>
		http.request({
			path: `${path}?${parameters}`,
			schema,
			...(signal && { signal }),
		})

	async function* pagesOf(
		path: string,
		parameters: URLSearchParams,
		signal?: AbortSignal,
	): AsyncGenerator<ReadPage> {
		let asked: URLSearchParams | undefined = parameters
		while (asked) {
			const { items, nextCursor }: v.InferOutput<typeof pageSchema> = await get(
				path,
				asked,
				pageSchema,
				signal,
			)
			asked =
				nextCursor === null
					? undefined
					: withParameters(asked, { cursor: nextCursor })
			yield { entries: items, next: asked }
		}
	}

	const since = (period: Period, parameters: URLSearchParams) =>
		withParameters(parameters, {
			from: rangeOf(period, now()).from.toISOString(),
		})

	const newest = async (path: string, signal?: AbortSignal) => {
		const limit = new URLSearchParams({ limit: String(latestSize) })
		const { items } = await get(path, limit, pageSchema, signal)
		return items
	}

	return {
		filterable,
		recent: (project: ProjectId, signal) =>
			newest(`/projects/${project}/audit-log`, signal),
		latest: (signal) => newest('/audit-log', signal),
		async refusals(signal) {
			const { facets } = await get(
				'/audit-log-summary',
				since('24h', new URLSearchParams({ parts: '1' })),
				summarySchema,
				signal,
			)
			const count = (reason: 'access' | 'maximum') =>
				facets.error
					.filter(({ value }) => refusalReasonOfCode(value) === reason)
					.reduce((total, facet) => total + facet.count, 0)
			return { access: count('access'), limits: count('maximum') }
		},
		async page(filter, { after, reach }, signal) {
			const conditions = conditionsOf(filter)
			if (!conditions) return { entries: [], hasMore: false }
			const path = pathOf(filter.organization, 'audit-log')
			const keyOf = (id: string) =>
				`${path}?${conditions} ${filter.period} ${id}`
			const resumption = after ? resumptions.get(keyOf(after)) : undefined
			const start = resumption
				? new URLSearchParams(resumption)
				: withParameters(since(filter.period, conditions), {
						limit: String(pageSize),
					})
			const answer = ({ entries, next }: ReadPage) => {
				const last = entries.at(-1)
				if (last && next) resumptions.set(keyOf(last.id), String(next))
				return { entries, hasMore: next !== undefined }
			}

			let skipped = resumption ? undefined : after
			let first: ReadPage | undefined
			const read: AuditEntry[] = []
			for await (const page of pagesOf(path, start, signal)) {
				if (skipped) {
					const found = page.entries.findIndex(({ id }) => id === skipped)
					if (found < 0) continue
					skipped = undefined
					const rest = page.entries.slice(found + 1)
					if (rest.length === 0 && page.next) continue
					return answer({ entries: rest, next: page.next })
				}
				if (after || !reach) return answer(page)
				first ??= page
				read.push(...page.entries)
				if (page.entries.some(({ id }) => id === reach))
					return answer({ entries: read, next: page.next })
			}
			return first ? answer(first) : { entries: [], hasMore: false }
		},
		async summary(filter, signal) {
			const conditions = conditionsOf(filter)
			if (!conditions) return emptySummary(filter, now())
			const body = await get(
				pathOf(filter.organization, 'audit-log-summary'),
				withParameters(since(filter.period, conditions), {
					parts: String(timelineParts),
				}),
				summarySchema,
				signal,
			)
			const total = severityCountOf(body.total)
			return {
				from: body.from,
				to: body.to,
				total: total.info + total.attention + total.error,
				severities: total,
				timeline: body.timeline.map(severityCountOf),
				facets: facetsOf(filter.query, (field) => tallyOf(field, body.facets)),
			}
		},
		async every(filter) {
			const conditions = conditionsOf(filter)
			if (!conditions) return []
			const every: AuditEntry[] = []
			for await (const { entries } of pagesOf(
				pathOf(filter.organization, 'audit-log'),
				withParameters(since(filter.period, conditions), {
					limit: String(largestPage),
				}),
			))
				every.push(...entries)
			return every
		},
		follow(scope, follower) {
			const conditions = conditionsOf(scope)
			if (!conditions) return () => {}
			const path = pathOf(scope.organization, 'audit-log')
			const parameters = withParameters(conditions, {
				limit: String(pageSize),
			})
			const link = new AbortController()
			let received: Set<string> | undefined
			let reading = false

			const unread = async (known: ReadonlySet<string>) => {
				const entries: AuditEntry[] = []
				for await (const page of pagesOf(path, parameters, link.signal)) {
					const end = page.entries.findIndex(({ id }) => known.has(id))
					if (end >= 0) return [...entries, ...page.entries.slice(0, end)]
					entries.push(...page.entries)
				}
				return entries
			}
			const poll = async () => {
				if (reading) return
				reading = true
				try {
					if (!received) {
						const { items } = await get(
							path,
							parameters,
							pageSchema,
							link.signal,
						)
						received = new Set(items.map(({ id }) => id))
						return
					}
					for (const entry of (await unread(received)).toReversed()) {
						if (link.signal.aborted) return
						received.add(entry.id)
						follower.onEntry(entry)
					}
				} catch {
					if (link.signal.aborted) return
					stop()
					follower.onLost()
				} finally {
					reading = false
				}
			}
			const cancel = schedule(() => void poll(), pollDelay)
			const stop = () => {
				link.abort()
				cancel()
			}
			void poll()
			return stop
		},
	}
}
