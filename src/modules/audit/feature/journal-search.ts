import type { OrganizationId } from '#/shared/domain/identifiers'
import type { AuditFilter } from '../domain/audit.port'
import { parseQuery } from '../domain/audit-query'
import { defaultPeriod, type Period, parsePeriod } from '../domain/period'

/** What the address of a journal holds. */
export interface JournalSearch {
	readonly query?: string | undefined
	readonly period?: Period | undefined
	readonly entry?: string | undefined
}

const textOf = (value: unknown) =>
	typeof value === 'string' && value !== '' ? value : undefined

/** The default one stays out of the address. */
export const writtenPeriod = (period: Period) =>
	period === defaultPeriod ? undefined : period

export function readJournalSearch({
	query,
	period,
	entry,
}: Record<string, unknown>): JournalSearch {
	return {
		query: textOf(query),
		period: writtenPeriod(parsePeriod(period) ?? defaultPeriod),
		entry: textOf(entry),
	}
}

export function filterOf(
	{ query = '', period = defaultPeriod }: JournalSearch,
	organization: OrganizationId | undefined,
): AuditFilter {
	return { query: parseQuery(query), period, organization }
}
