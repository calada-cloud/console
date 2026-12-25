import { queryOptions } from '@tanstack/react-query'
import type { ProjectId } from '#/shared/domain/identifiers'
import type { AuditPort } from '../domain/audit.port'

export const auditQueries = {
	recent: (port: AuditPort, project: ProjectId) =>
		queryOptions({
			queryKey: ['audit', project, 'recent'],
			queryFn: ({ signal }) => port.recent(project, signal),
		}),
}
