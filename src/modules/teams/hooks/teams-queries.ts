import { queryOptions } from '@tanstack/react-query'
import type { TeamId } from '#/shared/domain/identifiers'
import type { TeamsPort } from '../domain/teams.port'

export const teamsQueries = {
	list: (port: TeamsPort) =>
		queryOptions({
			queryKey: ['teams', 'list'],
			queryFn: ({ signal }) => port.list(signal),
		}),
	team: (port: TeamsPort, team: TeamId) =>
		queryOptions({
			queryKey: ['teams', 'team', team],
			queryFn: ({ signal }) => port.get(team, signal),
		}),
}
