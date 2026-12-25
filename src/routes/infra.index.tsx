import { createFileRoute } from '@tanstack/react-router'
import { auditQueries } from '#/modules/audit/hooks/audit-queries'
import { Overview } from '#/modules/platform/feature/overview'
import { platformQueries } from '#/modules/platform/hooks/platform-queries'
import { quotasQueries } from '#/modules/quotas/hooks/quotas-queries'
import { servicesQueries } from '#/modules/services/hooks/services-queries'
import { teamsQueries } from '#/modules/teams/hooks/teams-queries'

export const Route = createFileRoute('/infra/')({
	loader: ({ context: { ports, queryClient } }) => {
		void Promise.allSettled([
			queryClient.query(platformQueries.current(ports.platform)),
			queryClient.query(teamsQueries.list(ports.teams)),
			queryClient.query(quotasQueries.everyTeam(ports.quotas)),
			queryClient.query(servicesQueries.everywhere(ports.services)),
			queryClient.query(auditQueries.refusals(ports.audit)),
			queryClient.query(auditQueries.latest(ports.audit)),
		])
	},
	head: () => ({ meta: [{ title: "Vue d'ensemble · Calada" }] }),
	component: InfraOverview,
})

function InfraOverview() {
	const { session } = Route.useRouteContext()
	return <Overview currentTeam={session.currentProject.team.id} />
}
