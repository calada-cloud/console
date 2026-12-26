import {
	type AuditEntry,
	actionOf,
	categories,
	categoryOf,
	resourceOf,
	type Severity,
	severities,
	severityOf,
} from './audit-entry'
import {
	type AuditQuery,
	categoryWords,
	comparable,
	type QueryField,
	queryFields,
	severityWords,
} from './audit-query'
import type { TimeRange } from './period'

type Values = Readonly<Record<QueryField, string>>

/** An entry ready to be compared, so that a query does it once for thousands of them. */
export interface SearchableEntry {
	readonly entry: AuditEntry
	readonly values: Values
	readonly keys: Values
	readonly text: string
}

export function searchable(entry: AuditEntry): SearchableEntry {
	const values: Values = {
		severity: severityWords[severityOf(entry)],
		category: categoryWords[categoryOf(entry)],
		organization: entry.organization?.name ?? '',
		team: entry.team ?? '',
		actor: entry.actor.name,
		resource: resourceOf(entry),
		action: actionOf(entry),
	}
	const { severity, category, organization, team, actor, resource, action } =
		values
	return {
		entry,
		values,
		keys: {
			severity: comparable(severity),
			category: comparable(category),
			organization: comparable(organization),
			team: comparable(team),
			actor: comparable(actor),
			resource: comparable(resource),
			action: comparable(action),
		},
		text: comparable(
			[
				actor,
				action,
				resource,
				team,
				organization,
				entry.origin?.address,
				entry.id,
			].join(' '),
		),
	}
}

/** The fields that keep an entry out of a query, or nothing when a free word already does. */
type Matcher = (entry: SearchableEntry) => readonly QueryField[] | undefined

function matcherOf({ filters, words }: AuditQuery): Matcher {
	const searchedWords = words.map(comparable)
	const wanted = queryFields.flatMap((field) => {
		const values = filters.filter((filter) => filter.field === field)
		return values.length === 0
			? []
			: [
					{
						field,
						values: new Set(values.map(({ value }) => comparable(value))),
					},
				]
	})
	return ({ keys, text }) =>
		searchedWords.every((word) => text.includes(word))
			? wanted
					.filter(({ field, values }) => !values.has(keys[field]))
					.map(({ field }) => field)
			: undefined
}

function isIn({ from }: TimeRange, { entry }: SearchableEntry): boolean {
	return entry.at >= from
}

export function search(
	entries: readonly SearchableEntry[],
	query: AuditQuery,
	range: TimeRange,
): readonly AuditEntry[] {
	const rejectedBy = matcherOf(query)
	return entries
		.filter(
			(candidate) =>
				isIn(range, candidate) && rejectedBy(candidate)?.length === 0,
		)
		.map(({ entry }) => entry)
}

export const facetFields = [
	'severity',
	'category',
	'organization',
	'team',
	'actor',
	'resource',
] as const satisfies readonly QueryField[]

export type FacetField = (typeof facetFields)[number]

export interface FacetValue {
	readonly value: string
	readonly count: number
	readonly selected: boolean
}

export interface Facet {
	readonly field: FacetField
	readonly values: readonly FacetValue[]
}

export type SeverityCount = Readonly<Record<Severity, number>>

export interface AuditSummary extends TimeRange {
	readonly total: number
	readonly severities: SeverityCount
	/** The range cut in equal parts, oldest first. */
	readonly timeline: readonly SeverityCount[]
	readonly facets: readonly Facet[]
}

const timelineParts = 48
const facetSize = 6

export function summarize(
	entries: readonly SearchableEntry[],
	query: AuditQuery,
	range: TimeRange,
): AuditSummary {
	const rejectedBy = matcherOf(query)
	const total = { info: 0, attention: 0, error: 0 }
	const timeline = Array.from({ length: timelineParts }, () => ({
		info: 0,
		attention: 0,
		error: 0,
	}))
	const tallies = facetFields.map((field) => ({
		field,
		tally: startingTally(field),
	}))
	const from = range.from.getTime()
	const partLength = (range.to.getTime() - from) / timelineParts

	for (const candidate of entries) {
		if (!isIn(range, candidate)) continue
		const rejections = rejectedBy(candidate)
		if (!rejections) continue

		if (rejections.length === 0) {
			const severity = severityOf(candidate.entry)
			const part = Math.floor(
				(candidate.entry.at.getTime() - from) / partLength,
			)
			total[severity] += 1
			const counts = timeline[Math.min(part, timelineParts - 1)]
			if (counts) counts[severity] += 1
		}
		// A value stays offered next to the chosen one: only the other fields count.
		for (const { field, tally } of tallies) {
			if (rejections.some((rejecting) => rejecting !== field)) continue
			const key = candidate.keys[field]
			if (key === '') continue
			const known = tally.get(key)
			if (known) known.count += 1
			else tally.set(key, { value: candidate.values[field], count: 1 })
		}
	}

	return {
		...range,
		total: total.info + total.attention + total.error,
		severities: total,
		timeline,
		facets: tallies.map(({ field, tally }) => ({
			field,
			values: facetValues(field, tally, query),
		})),
	}
}

export type Tally = Map<string, { readonly value: string; count: number }>

/** Severities and categories are always offered, in the same order. */
export function startingTally(field: FacetField): Tally {
	const fixed =
		field === 'severity'
			? severities.map((severity) => severityWords[severity])
			: field === 'category'
				? categories.map((category) => categoryWords[category])
				: []
	return new Map(fixed.map((value) => [comparable(value), { value, count: 0 }]))
}

export function facetValues(
	field: FacetField,
	tally: Tally,
	{ filters }: AuditQuery,
): readonly FacetValue[] {
	const chosen = new Map(
		filters
			.filter((filter) => filter.field === field)
			.map(({ value }) => [comparable(value), value]),
	)
	const found = [...tally].map(([key, { value, count }]) => ({
		value,
		count,
		selected: chosen.has(key),
	}))
	if (field === 'severity' || field === 'category') return found

	const ranked = found.toSorted(
		(a, b) => b.count - a.count || a.value.localeCompare(b.value, 'fr'),
	)
	const missing = [...chosen]
		.filter(([key]) => !tally.has(key))
		.map(([, value]) => ({ value, count: 0, selected: true }))
	return [
		...ranked.filter(({ selected }, rank) => rank < facetSize || selected),
		...missing,
	]
}
