import { queryOptions } from '@tanstack/react-query'
import type { ProjectId } from '#/shared/domain/identifiers'
import type { AuditPort } from '../domain/audit.port'

export const auditQueries = {
	recent: (port: AuditPort, project: ProjectId) =>
		queryOptions({
			queryKey: ['audit', 'project', project],
			queryFn: ({ signal }) => port.recent(project, signal),
		}),
	latest: (port: AuditPort) =>
		queryOptions({
			queryKey: ['audit', 'latest'],
			queryFn: ({ signal }) => port.latest(signal),
		}),
	refusals: (port: AuditPort) =>
		queryOptions({
			queryKey: ['audit', 'refusals'],
			queryFn: ({ signal }) => port.refusals(signal),
		}),
}
