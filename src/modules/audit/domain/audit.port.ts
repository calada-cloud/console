import type { ProjectId } from '#/shared/domain/identifiers'
import type { AuditEntry } from './audit-entry'

export interface AuditPort {
	/** The last changes of a project, newest first. */
	recent(
		project: ProjectId,
		signal?: AbortSignal,
	): Promise<readonly AuditEntry[]>
}
