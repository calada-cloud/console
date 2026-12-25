import { useQuery } from '@tanstack/react-query'
import { usePorts } from '#/app/use-ports'
import type { TeamId } from '#/shared/domain/identifiers'
import { quotasQueries } from './quotas-queries'

export function useQuota(team: TeamId) {
	return useQuery(quotasQueries.team(usePorts().quotas, team))
}

export function useEveryQuota() {
	return useQuery(quotasQueries.everyTeam(usePorts().quotas))
}

export function useRules(team: TeamId) {
	return useQuery(quotasQueries.rules(usePorts().quotas, team))
}
