import { useQuery } from '@tanstack/react-query'
import { usePorts } from '#/app/use-ports'
import type { TeamId } from '#/shared/domain/identifiers'
import { teamsQueries } from './teams-queries'

export function useMembers(team: TeamId) {
	return useQuery(teamsQueries.members(usePorts().teams, team))
}
