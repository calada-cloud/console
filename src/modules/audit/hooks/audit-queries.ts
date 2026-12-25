import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query'
import type { ProjectId } from '#/shared/domain/identifiers'
import type { AuditFilter, AuditPort } from '../domain/audit.port'
import { writeQuery } from '../domain/audit-query'

const everything = ['audit'] as const

export const auditQueries = {
	everything,
	recent: (port: AuditPort, project: ProjectId) =>
		queryOptions({
			queryKey: [...everything, 'project', project],
			queryFn: ({ signal }) => port.recent(project, signal),
		}),
	latest: (port: AuditPort) =>
		queryOptions({
			queryKey: [...everything, 'latest'],
			queryFn: ({ signal }) => port.latest(signal),
		}),
	refusals: (port: AuditPort) =>
		queryOptions({
			queryKey: [...everything, 'refusals'],
			queryFn: ({ signal }) => port.refusals(signal),
		}),
	summary: (port: AuditPort, filter: AuditFilter) =>
		queryOptions({
			queryKey: [...everything, 'summary', ...keyOf(filter)],
			queryFn: ({ signal }) => port.summary(filter, signal),
		}),
	/** The first page goes down to the entry to reach, out of the key: the entries are the same. */
	entries: (port: AuditPort, filter: AuditFilter, reach: string | undefined) =>
		infiniteQueryOptions({
			queryKey: [...everything, 'entries', ...keyOf(filter)],
			queryFn: ({ pageParam: after, signal }) =>
				port.page(filter, after ? { after } : { reach }, signal),
			initialPageParam: '',
			getNextPageParam: ({ entries, hasMore }) =>
				hasMore ? entries.at(-1)?.id : undefined,
			refetchOnWindowFocus: false,
			refetchOnReconnect: false,
		}),
}

/** Two spellings of the same query give the same entries. */
function keyOf({ query, period, organization }: AuditFilter) {
	return [writeQuery(query), period, organization]
}
