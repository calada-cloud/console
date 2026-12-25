import { createFileRoute } from '@tanstack/react-router'
import { quotasQueries } from '#/modules/quotas/hooks/quotas-queries'
import { requireTeamPage } from '#/modules/session/domain/session'
import { TeamPage } from '#/modules/teams/feature/team-page'
import { teamsQueries } from '#/modules/teams/hooks/teams-queries'
import { TeamPageSkeleton } from '#/modules/teams/ui/team-page-skeleton'
import { NotFound } from '#/shared/domain/errors'
import { parseTeamId } from '#/shared/domain/identifiers'

export const Route = createFileRoute(
	'/organizations/$organization/teams/$team',
)({
	beforeLoad: ({ context, params }) =>
		requireTeamPage(context.session, context.organization, params.team),
	loader: async ({ context: { ports, queryClient, organization }, params }) => {
		const id = parseTeamId(params.team)
		if (!id) throw new NotFound()
		void Promise.allSettled([
			queryClient.query(quotasQueries.team(ports.quotas, id)),
			...(organization.manages
				? [
						queryClient.query(
							quotasQueries.ofOrganization(ports.quotas, organization.id),
						),
					]
				: []),
			queryClient.query(quotasQueries.rules(ports.quotas, id)),
		])
		const team = await queryClient.query({
			...teamsQueries.team(ports.teams, id),
			staleTime: 'static',
		})
		if (team.organization.id !== organization.id) throw new NotFound()
		return { team }
	},
	head: ({ loaderData }) => ({
		meta: [{ title: `${loaderData?.team.name ?? 'Équipe'} · Calada` }],
	}),
	pendingComponent: TeamPageSkeleton,
	component: OrganizationTeam,
})

function OrganizationTeam() {
	return (
		<TeamPage
			id={Route.useLoaderData().team.id}
			manages={Route.useRouteContext().organization.manages}
		/>
	)
}
