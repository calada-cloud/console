import { normalizeText } from '#/shared/domain/text'

interface Ref {
	readonly id: string
	readonly name: string
}

export interface FakeEntry {
	readonly id: string
	readonly at: string
	readonly actor: Ref
	readonly action: string
	readonly outcome: 'allowed' | 'refused' | 'failed'
	readonly organization: Ref | null
	readonly team: Ref | null
	readonly project: Ref | null
	readonly service: { readonly kind: string; readonly name: string } | null
	readonly beneficiary: (Ref & { readonly kind: string }) | null
	readonly member: Ref | null
	readonly changes: readonly {
		readonly path: string
		readonly before: string | number | boolean | null
		readonly after: string | number | boolean | null
	}[]
	readonly error: {
		readonly code: string
		readonly details: Readonly<Record<string, unknown>>
	} | null
}

const exemple = { id: 'exemple', name: 'Exemple' }
const exempleLabo = { id: 'exemple-labo', name: 'Exemple Labo' }
const produitWeb = { id: 'produit-web', name: 'Produit web' }
const donnees = { id: 'donnees', name: 'Données' }
const recherche = { id: 'recherche', name: 'Recherche' }
const boutique = { id: 'boutique', name: 'Boutique' }
const tom = { id: 'tom.nguyen@example.org', name: 'Tom Nguyen' }
const samira = { id: 'samira.benali@example.org', name: 'Samira Benali' }

export const refusedCreation: FakeEntry = {
	id: 'evt_01jfy2m8r4',
	at: '2026-12-25T08:48:03.120Z',
	actor: tom,
	action: 'service.create',
	outcome: 'refused',
	organization: exemple,
	team: produitWeb,
	project: boutique,
	service: { kind: 'database', name: 'stats-db' },
	beneficiary: null,
	member: null,
	changes: [{ path: '/resources/memory', before: null, after: '24Gi' }],
	error: {
		code: 'maximum_exceeded',
		details: {
			maximum: { memory: '16Gi' },
			requested: { memory: '24Gi' },
		},
	},
}

export const quotaUpdate: FakeEntry = {
	id: 'evt_01jfx9d2k7',
	at: '2026-12-24T15:10:08.004Z',
	actor: samira,
	action: 'quota.update',
	outcome: 'allowed',
	organization: exemple,
	team: donnees,
	project: null,
	service: null,
	beneficiary: null,
	member: null,
	changes: [{ path: '/limit/memory', before: '64Gi', after: '96Gi' }],
	error: null,
}

const minute = 60_000

export function fakeEntry(
	id: string,
	minutesAgo: number,
	changes: Partial<FakeEntry> = {},
): FakeEntry {
	return {
		id,
		at: new Date(Date.now() - minutesAgo * minute).toISOString(),
		actor: tom,
		action: 'service.create',
		outcome: 'allowed',
		organization: exemple,
		team: produitWeb,
		project: boutique,
		service: { kind: 'database', name: 'boutique-db' },
		beneficiary: null,
		member: null,
		changes: [],
		error: null,
		...changes,
	}
}

export function sampleEntries(): readonly FakeEntry[] {
	const refused = (code: string) => ({
		outcome: 'refused' as const,
		error: { code, details: {} },
	})
	return [
		fakeEntry('evt_a', 2),
		fakeEntry('evt_b', 5, refused('forbidden')),
		fakeEntry('evt_c', 9, {
			...refusedCreation,
			id: 'evt_c',
			at: new Date(Date.now() - 9 * minute).toISOString(),
		}),
		fakeEntry('evt_d', 12, { action: 'service.update' }),
		fakeEntry('evt_e', 20, {
			organization: exempleLabo,
			team: recherche,
			project: { id: 'corpus', name: 'Corpus' },
		}),
		fakeEntry('evt_f', 30, {
			action: 'organization.create',
			outcome: 'failed',
			organization: null,
			team: null,
			project: null,
			service: null,
			error: { code: 'unavailable', details: {} },
		}),
		...Array.from({ length: 240 }, (_, index) =>
			fakeEntry(`evt_old_${index}`, 60 + index * 30, {
				...(index % 4 === 0 && {
					organization: exempleLabo,
					team: recherche,
					project: null,
				}),
			}),
		),
	]
}

const resourceName = ({ service, project, team, organization }: FakeEntry) =>
	service?.name ?? project?.name ?? team?.name ?? organization?.name

const refValues = (ref: Ref | null) => (ref ? [ref.id, ref.name] : [])

const filters: Readonly<
	Record<string, (entry: FakeEntry) => readonly (string | undefined)[]>
> = {
	outcome: ({ outcome }) => [outcome],
	error: ({ error }) => [error?.code],
	action: ({ action }) => [action],
	organization: ({ organization }) => refValues(organization),
	team: ({ team }) => refValues(team),
	actor: ({ actor }) => refValues(actor),
	resource: (entry) => [resourceName(entry)],
}

function keeps(
	entry: FakeEntry,
	params: URLSearchParams,
	ignored?: string,
): boolean {
	const from = params.get('from')
	const to = params.get('to')
	if (from && Date.parse(entry.at) < Date.parse(from)) return false
	if (to && Date.parse(entry.at) >= Date.parse(to)) return false
	const text = normalizeText(
		[
			entry.actor.name,
			entry.action,
			resourceName(entry),
			entry.team?.name,
			entry.organization?.name,
			entry.id,
		].join(' '),
	)
	const words = (params.get('search') ?? '').split(' ')
	if (!words.every((word) => text.includes(normalizeText(word)))) return false
	return Object.entries(filters).every(([name, valuesOf]) => {
		const wanted = params.getAll(name).map(normalizeText)
		return (
			name === ignored ||
			wanted.length === 0 ||
			valuesOf(entry).some(
				(value) => value && wanted.includes(normalizeText(value)),
			)
		)
	})
}

function pageOf(entries: readonly FakeEntry[], params: URLSearchParams) {
	const kept = entries.filter((entry) => keeps(entry, params))
	const cursor = params.get('cursor')
	const start = cursor
		? kept.findIndex(({ id }) => `after:${id}` === cursor) + 1
		: 0
	const end = start + Number(params.get('limit') ?? '50')
	const last = kept[end - 1]
	return {
		items: kept.slice(start, end),
		nextCursor: end < kept.length && last ? `after:${last.id}` : null,
	}
}

const countsOf = (entries: readonly FakeEntry[]) => ({
	allowed: entries.filter(({ outcome }) => outcome === 'allowed').length,
	refused: entries.filter(({ outcome }) => outcome === 'refused').length,
	failed: entries.filter(({ outcome }) => outcome === 'failed').length,
})

const facetValues: Readonly<
	Record<string, (entry: FakeEntry) => readonly [string, string | null][]>
> = {
	outcome: ({ outcome }) => [[outcome, null]],
	error: ({ error }) => (error ? [[error.code, null]] : []),
	action: ({ action }) => [[action, null]],
	organization: ({ organization }) =>
		organization ? [[organization.id, organization.name]] : [],
	team: ({ team }) => (team ? [[team.id, team.name]] : []),
	actor: ({ actor }) => [[actor.id, actor.name]],
	resource: (entry) => {
		const name = resourceName(entry)
		return name ? [[name, name]] : []
	},
}

function facetOf(
	field: string,
	entries: readonly FakeEntry[],
	params: URLSearchParams,
) {
	const tally = new Map<
		string,
		{ value: string; name: string | null; count: number }
	>()
	for (const entry of entries.filter((one) => keeps(one, params, field)))
		for (const [value, name] of facetValues[field]?.(entry) ?? []) {
			const known = tally.get(value)
			if (known) known.count += 1
			else tally.set(value, { value, name, count: 1 })
		}
	return [...tally.values()].toSorted((a, b) => b.count - a.count).slice(0, 10)
}

function summaryOf(entries: readonly FakeEntry[], params: URLSearchParams) {
	const from = Date.parse(params.get('from') ?? '')
	const to = Date.parse(params.get('to') ?? new Date().toISOString())
	const parts = Number(params.get('parts') ?? '48')
	const kept = entries.filter((entry) => keeps(entry, params))
	const partOf = ({ at }: FakeEntry) =>
		Math.min(
			Math.floor(((Date.parse(at) - from) / (to - from)) * parts),
			parts - 1,
		)
	return {
		from: new Date(from).toISOString(),
		to: new Date(to).toISOString(),
		total: countsOf(kept),
		timeline: Array.from({ length: parts }, (_, part) =>
			countsOf(kept.filter((entry) => partOf(entry) === part)),
		),
		facets: Object.fromEntries(
			Object.keys(facetValues).map((field) => [
				field,
				facetOf(field, entries, params),
			]),
		),
	}
}

const failure = (status: number, code: string) =>
	Response.json({ code, message: code, status, details: {} }, { status })

const route =
	/^\/api\/v1(?:\/(organizations|projects)\/([^/]+))?\/(audit-log|audit-log-summary)$/

export function createFakeAuditApi(initial = sampleEntries()) {
	let entries = [...initial]
	const requests: URL[] = []
	const send: typeof fetch = async (input, init) => {
		init?.signal?.throwIfAborted()
		const url = new URL(String(input))
		requests.push(url)
		const [, scope, id, leaf] = route.exec(url.pathname) ?? []
		if (!leaf) return failure(404, 'not_found')
		const inScope = entries
			.filter((entry) =>
				scope === 'organizations'
					? entry.organization?.id === id
					: scope !== 'projects' ||
						(entry.project?.id === id && entry.outcome === 'allowed'),
			)
			.toSorted((a, b) => Date.parse(b.at) - Date.parse(a.at))
		if (scope && inScope.length === 0) return failure(404, 'not_found')
		return Response.json(
			leaf === 'audit-log'
				? pageOf(inScope, url.searchParams)
				: summaryOf(inScope, url.searchParams),
		)
	}
	return {
		fetch: send,
		requests,
		add: (entry: FakeEntry) => {
			entries = [entry, ...entries]
		},
	}
}
