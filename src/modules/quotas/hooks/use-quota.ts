import { useQuery } from '@tanstack/react-query'
import { usePorts } from '#/app/use-ports'
import type { TeamId } from '#/shared/domain/identifiers'
import { quotasQueries } from './quotas-queries'

export function useQuota(team: TeamId) {
	return useQuery(quotasQueries.team(usePorts().quotas, team))
}
