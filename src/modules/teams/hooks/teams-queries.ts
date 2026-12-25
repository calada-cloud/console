import { queryOptions } from '@tanstack/react-query'
import type { TeamId } from '#/shared/domain/identifiers'
import type { TeamsPort } from '../domain/teams.port'

export const teamsQueries = {
	members: (port: TeamsPort, team: TeamId) =>
		queryOptions({
			queryKey: ['teams', team, 'members'],
			queryFn: ({ signal }) => port.members(team, signal),
		}),
}
