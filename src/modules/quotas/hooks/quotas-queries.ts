import { queryOptions } from '@tanstack/react-query'
import type { TeamId } from '#/shared/domain/identifiers'
import type { QuotasPort } from '../domain/quotas.port'

export const quotasQueries = {
	team: (port: QuotasPort, team: TeamId) =>
		queryOptions({
			queryKey: ['quotas', 'team', team],
			queryFn: ({ signal }) => port.get(team, signal),
		}),
	everyTeam: (port: QuotasPort) =>
		queryOptions({
			queryKey: ['quotas', 'every-team'],
			queryFn: ({ signal }) => port.everyTeam(signal),
		}),
	rules: (port: QuotasPort, team: TeamId) =>
		queryOptions({
			queryKey: ['quotas', 'rules', team],
			queryFn: ({ signal }) => port.rules(team, signal),
		}),
}
