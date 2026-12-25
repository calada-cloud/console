import { createFileRoute } from '@tanstack/react-router'
import { platformQueries } from '#/modules/platform/hooks/platform-queries'
import { quotasQueries } from '#/modules/quotas/hooks/quotas-queries'
import { TeamPage } from '#/modules/teams/feature/team-page'
import { teamsQueries } from '#/modules/teams/hooks/teams-queries'
import { TeamPageSkeleton } from '#/modules/teams/ui/team-page-skeleton'
import { NotFound } from '#/shared/domain/errors'
import { parseTeamId } from '#/shared/domain/identifiers'

export const Route = createFileRoute('/infra/teams/$team')({
	loader: async ({ context: { ports, queryClient }, params }) => {
		const id = parseTeamId(params.team)
		if (!id) throw new NotFound()
		void Promise.allSettled([
			queryClient.query(quotasQueries.team(ports.quotas, id)),
			queryClient.query(quotasQueries.everyTeam(ports.quotas)),
			queryClient.query(quotasQueries.rules(ports.quotas, id)),
			queryClient.query(platformQueries.current(ports.platform)),
		])
		return {
			team: await queryClient.query({
				...teamsQueries.team(ports.teams, id),
				staleTime: 'static',
			}),
		}
	},
	head: ({ loaderData }) => ({
		meta: [{ title: `${loaderData?.team.name ?? 'Équipe'} · Calada` }],
	}),
	pendingComponent: TeamPageSkeleton,
	component: InfraTeam,
})

function InfraTeam() {
	return <TeamPage id={Route.useLoaderData().team.id} />
}
