import type { ProjectId } from '#/shared/domain/identifiers'
import type { AuditEntry, RefusalCount } from './audit-entry'
import type { AuditQuery } from './audit-query'
import type { AuditSummary } from './audit-search'
import type { Period } from './period'

export interface AuditFilter {
	readonly query: AuditQuery
	readonly period: Period
}

export interface PageRequest {
	/** The id of the last entry already read. */
	readonly after?: string | undefined
	/** An entry the page must go down to, when the filter keeps it. */
	readonly reach?: string | undefined
}

export interface AuditPage {
	readonly entries: readonly AuditEntry[]
	readonly hasMore: boolean
}

export interface AuditFollower {
	readonly onEntry: (entry: AuditEntry) => void
	/** The link broke: no other entry will come. */
	readonly onLost: () => void
}

export interface AuditPort {
	/** The last changes of a project, newest first. */
	recent(
		project: ProjectId,
		signal?: AbortSignal,
	): Promise<readonly AuditEntry[]>
	/** The last changes of the whole platform and what went wrong, newest first. */
	latest(signal?: AbortSignal): Promise<readonly AuditEntry[]>
	/** What was refused during the last 24 hours. */
	refusals(signal?: AbortSignal): Promise<RefusalCount>
	/** One page of the entries a filter keeps, newest first. */
	page(
		filter: AuditFilter,
		request: PageRequest,
		signal?: AbortSignal,
	): Promise<AuditPage>
	summary(filter: AuditFilter, signal?: AbortSignal): Promise<AuditSummary>
	/** All the entries a filter keeps, newest first. */
	every(filter: AuditFilter): Promise<readonly AuditEntry[]>
	/** Tells each new entry the query keeps, until the returned function is called. */
	follow(query: AuditQuery, follower: AuditFollower): () => void
}
