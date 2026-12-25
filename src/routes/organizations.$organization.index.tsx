import { createFileRoute } from '@tanstack/react-router'
import { OrganizationPage } from '#/modules/organizations/feature/organization-page'
import { organizationsQueries } from '#/modules/organizations/hooks/organizations-queries'
import { platformQueries } from '#/modules/platform/hooks/platform-queries'
import { quotasQueries } from '#/modules/quotas/hooks/quotas-queries'
import { isInfra } from '#/modules/session/domain/session'
import { teamsQueries } from '#/modules/teams/hooks/teams-queries'

export const Route = createFileRoute('/organizations/$organization/')({
	loader: ({ context: { ports, queryClient, organization, session } }) => {
		void Promise.allSettled([
			queryClient.query(
				organizationsQueries.details(ports.organizations, organization.id),
			),
			queryClient.query(
				teamsQueries.ofOrganization(ports.teams, organization.id),
			),
			queryClient.query(
				quotasQueries.ofOrganization(ports.quotas, organization.id),
			),
			...(isInfra(session)
				? [
						queryClient.query(quotasQueries.everyOrganization(ports.quotas)),
						queryClient.query(platformQueries.current(ports.platform)),
					]
				: []),
		])
	},
	head: ({ match }) => ({
		meta: [{ title: `${match.context.organization.name} · Calada` }],
	}),
	component: OrganizationHome,
})

function OrganizationHome() {
	return (
		<OrganizationPage organization={Route.useRouteContext().organization} />
	)
}
