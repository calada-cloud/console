import { describe, expect, it } from 'vitest'
import { organizationId, serviceName } from '#/shared/domain/identifiers'
import type { AuditEntry } from './audit-entry'
import { parseQuery } from './audit-query'
import {
	type FacetField,
	type SearchableEntry,
	search,
	searchable,
	summarize,
} from './audit-search'
import { rangeOf } from './period'

const now = new Date(Date.UTC(2027, 0, 12, 12))
const range = rangeOf('24h', now)

interface Sample {
	readonly hoursAgo: number
	readonly actor?: string
	readonly team?: string
	readonly service?: string
	readonly refused?: boolean
}

function entryOf(
	{
		hoursAgo,
		actor = 'boutique-api',
		team = 'Produit web',
		service = 'boutique-db',
		refused = false,
	}: Sample,
	index: number,
): AuditEntry {
	return {
		id: `evt_${index}`,
		at: new Date(now.getTime() - hoursAgo * 60 * 60_000),
		actor: { name: actor, kind: 'application' },
		organization: { id: organizationId('north'), name: 'North' },
		team,
		origin: { address: '10.42.0.7', via: 'application' },
		service: serviceName(service),
		...(refused
			? {
					action: 'db.write',
					outcome: 'refused',
					reason: 'access',
					role: 'write',
				}
			: { action: 'db.connect', outcome: 'allowed' }),
	}
}

const samples: readonly SearchableEntry[] = [
	{ hoursAgo: 1 },
	{ hoursAgo: 2, actor: 'Léa Martin' },
	{ hoursAgo: 3, actor: 'export-ventes', team: 'Données', refused: true },
	{ hoursAgo: 4, team: 'Données', service: 'ventes-db' },
	{ hoursAgo: 30 },
]
	.map(entryOf)
	.map(searchable)

const idsFor = (query: string) =>
	search(samples, parseQuery(query), range).map(({ id }) => id)

describe('search', () => {
	it.each([
		['', ['evt_0', 'evt_1', 'evt_2', 'evt_3']],
		['equipe:données', ['evt_2', 'evt_3']],
		['equipe:donnees equipe:"produit web"', idsFor('')],
		['equipe:données gravite:attention', ['evt_2']],
		['type:données action:db.connect', ['evt_0', 'evt_1', 'evt_3']],
		['acteur:"lea martin"', ['evt_1']],
		['lea', ['evt_1']],
		['ventes db', ['evt_2', 'evt_3']],
		['evt_3', ['evt_3']],
		['10.42.0.7 léa', ['evt_1']],
		['equipe:donn', []],
	])('keeps what « %s » describes', (query, ids) => {
		expect(idsFor(query)).toEqual(ids)
	})

	it('goes back further with a longer period', () => {
		expect(
			search(samples, parseQuery(''), rangeOf('7d', now)).map(({ id }) => id),
		).toContain('evt_4')
	})
})

describe('summary', () => {
	const summaryFor = (query: string) =>
		summarize(samples, parseQuery(query), range)
	const facet = (query: string, field: FacetField) =>
		summaryFor(query)
			.facets.find((candidate) => candidate.field === field)
			?.values.map(({ value, count, selected }) =>
				selected ? [value, count, 'selected'] : [value, count],
			)

	it('counts the entries of the period by severity', () => {
		expect(summaryFor('')).toMatchObject({
			total: 4,
			severities: { info: 3, attention: 1, error: 0 },
		})
	})

	it('spreads them over the period, oldest first', () => {
		const { timeline } = summaryFor('')

		expect(timeline).toHaveLength(48)
		expect(
			timeline.flatMap((counts, part) =>
				counts.info + counts.attention > 0 ? [[part, counts]] : [],
			),
		).toEqual([
			[40, { info: 1, attention: 0, error: 0 }],
			[42, { info: 0, attention: 1, error: 0 }],
			[44, { info: 1, attention: 0, error: 0 }],
			[46, { info: 1, attention: 0, error: 0 }],
		])
	})

	it('puts what just happened in the last part', () => {
		const [first] = [{ hoursAgo: 0 }].map(entryOf).map(searchable)
		const { timeline } = summarize(first ? [first] : [], parseQuery(''), range)

		expect(timeline.at(-1)).toEqual({ info: 1, attention: 0, error: 0 })
	})

	it('offers the most frequent values first, then by name', () => {
		expect(facet('', 'actor')).toEqual([
			['boutique-api', 2],
			['export-ventes', 1],
			['Léa Martin', 1],
		])
	})

	it('keeps offering the other values of a chosen field', () => {
		expect(facet('equipe:données', 'team')).toEqual([
			['Données', 2, 'selected'],
			['Produit web', 2],
		])
		expect(facet('equipe:données', 'resource')).toEqual([
			['boutique-db', 1],
			['ventes-db', 1],
		])
	})

	it('offers the organizations, and no team for what is about one of them', () => {
		const about: AuditEntry = {
			id: 'evt_9',
			at: now,
			actor: { name: 'Ada', kind: 'person' },
			organization: { id: organizationId('south'), name: 'South' },
			origin: { address: '10.8.0.4', via: 'console' },
			action: 'organization.create',
			outcome: 'allowed',
		}
		const { facets } = summarize(
			[...samples, searchable(about)],
			parseQuery('organisation:south'),
			range,
		)
		const valuesOf = (field: FacetField) =>
			facets.find((facet) => facet.field === field)?.values

		expect(valuesOf('organization')).toEqual([
			{ value: 'North', count: 4, selected: false },
			{ value: 'South', count: 1, selected: true },
		])
		expect(valuesOf('team')).toEqual([])
	})

	it('always offers each severity, even without any entry', () => {
		expect(facet('gravite:erreur', 'severity')).toEqual([
			['info', 3],
			['attention', 1],
			['erreur', 0, 'selected'],
		])
	})

	it('keeps showing a chosen value that nothing matches', () => {
		expect(facet('acteur:Inconnu', 'actor')).toEqual([
			['boutique-api', 2],
			['export-ventes', 1],
			['Léa Martin', 1],
			['Inconnu', 0, 'selected'],
		])
	})

	it('offers six values, and the chosen ones beyond', () => {
		const many = Array.from({ length: 9 }, (_, index) => ({
			hoursAgo: index,
			actor: `app-${index}`,
		}))
			.map(entryOf)
			.map(searchable)
		const actors = summarize(
			many,
			parseQuery('acteur:app-8'),
			range,
		).facets.find(({ field }) => field === 'actor')?.values

		expect(actors?.map(({ value }) => value)).toEqual([
			'app-0',
			'app-1',
			'app-2',
			'app-3',
			'app-4',
			'app-5',
			'app-8',
		])
	})
})

describe('searching an entry without origin nor organization', () => {
	const bare = searchable({
		id: 'evt_bare',
		at: now,
		actor: { name: 'Ada' },
		action: 'other',
		contractAction: 'service.update',
		outcome: 'allowed',
		resource: 'web-db',
	})

	it('finds it by its contract action', () => {
		expect(
			search([bare], parseQuery('action:service.update ada'), range),
		).toHaveLength(1)
	})

	it('offers no organization for it', () => {
		const { facets } = summarize([bare], parseQuery(''), range)

		expect(
			facets.find(({ field }) => field === 'organization')?.values,
		).toEqual([])
	})
})
