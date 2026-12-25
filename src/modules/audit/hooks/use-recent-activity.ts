import { useQuery } from '@tanstack/react-query'
import { usePorts } from '#/app/use-ports'
import type { ProjectId } from '#/shared/domain/identifiers'
import { auditQueries } from './audit-queries'

export function useRecentActivity(project: ProjectId) {
	return useQuery(auditQueries.recent(usePorts().audit, project))
}
