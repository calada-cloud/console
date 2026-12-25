import type { ProjectId } from '#/shared/domain/identifiers'
import type { AuditEntry, RefusalCount } from './audit-entry'

export interface AuditPort {
	/** The last changes of a project, newest first. */
	recent(
		project: ProjectId,
		signal?: AbortSignal,
	): Promise<readonly AuditEntry[]>
	/** The last entries of the whole platform, refusals included, newest first. */
	latest(signal?: AbortSignal): Promise<readonly AuditEntry[]>
	/** What was refused during the last 24 hours. */
	refusals(signal?: AbortSignal): Promise<RefusalCount>
}
