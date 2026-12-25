import { queryOptions } from '@tanstack/react-query'
import type { OrganizationId, TeamId } from '#/shared/domain/identifiers'
import type { QuotasPort } from '../domain/quotas.port'

export const quotasQueries = {
	team: (port: QuotasPort, team: TeamId) =>
		queryOptions({
			queryKey: ['quotas', 'team', team],
			queryFn: ({ signal }) => port.get(team, signal),
		}),
	ofOrganization: (port: QuotasPort, organization: OrganizationId) =>
		queryOptions({
			queryKey: ['quotas', 'organization', organization],
			queryFn: ({ signal }) => port.ofOrganization(organization, signal),
		}),
	everyOrganization: (port: QuotasPort) =>
		queryOptions({
			queryKey: ['quotas', 'every-organization'],
			queryFn: ({ signal }) => port.everyOrganization(signal),
		}),
	rules: (port: QuotasPort, team: TeamId) =>
		queryOptions({
			queryKey: ['quotas', 'rules', team],
			queryFn: ({ signal }) => port.rules(team, signal),
		}),
}
