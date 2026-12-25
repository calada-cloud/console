import { normalizeText } from '#/shared/domain/text'
import type { Category, Severity } from './audit-entry'

export const queryFields = [
	'severity',
	'category',
	'organization',
	'team',
	'actor',
	'resource',
	'action',
] as const

export type QueryField = (typeof queryFields)[number]

export interface QueryFilter {
	readonly field: QueryField
	readonly value: string
}

/** Filters on one field add up, filters on different fields narrow down. */
export interface AuditQuery {
	readonly filters: readonly QueryFilter[]
	readonly words: readonly string[]
}

const fieldWords = {
	severity: 'gravite',
	category: 'type',
	organization: 'organisation',
	team: 'equipe',
	actor: 'acteur',
	resource: 'ressource',
	action: 'action',
} as const satisfies Record<QueryField, string>

export const severityWords = {
	info: 'info',
	attention: 'attention',
	error: 'erreur',
} as const satisfies Record<Severity, string>

export const categoryWords = {
	administration: 'administration',
	data: 'données',
	system: 'système',
} as const satisfies Record<Category, string>

const token = /(\p{L}+):(?:"([^"]*)"?|(\S*))|\S+/gu

export function parseQuery(text: string): AuditQuery {
	const filters: QueryFilter[] = []
	const words: string[] = []
	for (const [raw, name = '', quoted, bare] of text.matchAll(token)) {
		const field = queryFields.find(
			(candidate) => fieldWords[candidate] === normalizeText(name),
		)
		const value = withoutQuotes(field ? (quoted ?? bare ?? '') : raw).trim()
		if (value === '') continue
		if (field) filters.push({ field, value })
		else words.push(value)
	}
	return { filters, words }
}

export function writeQuery({ filters, words }: AuditQuery): string {
	return [...filters.map(writeFilter), ...words].join(' ')
}

export function hasFilter(
	{ filters }: AuditQuery,
	searched: QueryFilter,
): boolean {
	return filters.some((filter) => isSame(filter, searched))
}

export function toggleFilter(text: string, toggled: QueryFilter): string {
	const query = parseQuery(text)
	return writeQuery({
		...query,
		filters: hasFilter(query, toggled)
			? query.filters.filter((filter) => !isSame(filter, toggled))
			: [...query.filters, toggled],
	})
}

/** What two spellings of a value have in common. */
export function comparable(value: string): string {
	return normalizeText(withoutQuotes(value))
}

function isSame(a: QueryFilter, b: QueryFilter): boolean {
	return a.field === b.field && comparable(a.value) === comparable(b.value)
}

function writeFilter({ field, value }: QueryFilter): string {
	const written = withoutQuotes(value)
	return `${fieldWords[field]}:${/\s/.test(written) ? `"${written}"` : written}`
}

function withoutQuotes(text: string): string {
	return text.replaceAll('"', '')
}
