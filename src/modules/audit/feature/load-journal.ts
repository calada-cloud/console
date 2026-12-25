import type { QueryClient } from '@tanstack/react-query'
import type { OrganizationId } from '#/shared/domain/identifiers'
import type { AuditPort } from '../domain/audit.port'
import { auditQueries } from '../hooks/audit-queries'
import { filterOf, type JournalSearch } from './journal-search'

/** Starts loading what the journal shows. */
export function loadJournal(
	audit: AuditPort,
	queryClient: QueryClient,
	search: JournalSearch,
	organization?: OrganizationId,
): void {
	const filter = filterOf(search, organization)
	void Promise.allSettled([
		queryClient.query(auditQueries.summary(audit, filter)),
		queryClient.infiniteQuery(
			auditQueries.entries(audit, filter, search.entry),
		),
	])
}
