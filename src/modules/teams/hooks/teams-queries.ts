import { queryOptions } from '@tanstack/react-query'
import type { OrganizationId, TeamId } from '#/shared/domain/identifiers'
import type { TeamsPort } from '../domain/teams.port'

export const teamsQueries = {
	everyKey: ['teams'],
	list: (port: TeamsPort) =>
		queryOptions({
			queryKey: ['teams', 'list'],
			queryFn: ({ signal }) => port.list(signal),
		}),
	ofOrganization: (port: TeamsPort, organization: OrganizationId) =>
		queryOptions({
			queryKey: ['teams', 'organization', organization],
			queryFn: ({ signal }) => port.ofOrganization(organization, signal),
		}),
	team: (port: TeamsPort, team: TeamId) =>
		queryOptions({
			queryKey: ['teams', 'team', team],
			queryFn: ({ signal }) => port.get(team, signal),
		}),
}
