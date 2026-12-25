import { queryOptions } from '@tanstack/react-query'
import type { TeamId } from '#/shared/domain/identifiers'
import type { QuotasPort } from '../domain/quotas.port'

export const quotasQueries = {
	team: (port: QuotasPort, team: TeamId) =>
		queryOptions({
			queryKey: ['quotas', team],
			queryFn: ({ signal }) => port.get(team, signal),
		}),
}
