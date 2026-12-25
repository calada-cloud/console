import { createFileRoute } from '@tanstack/react-router'
import { auditQueries } from '#/modules/audit/hooks/audit-queries'
import { quotasQueries } from '#/modules/quotas/hooks/quotas-queries'
import { ProjectHome } from '#/modules/services/feature/project-home'
import { servicesQueries } from '#/modules/services/hooks/services-queries'

export const Route = createFileRoute('/projects/$project/')({
	head: ({ match }) => ({
		meta: [{ title: `${match.context.project.name} · Calada` }],
	}),
	loader: ({ context: { ports, project, queryClient } }) => {
		void Promise.allSettled([
			queryClient.query(servicesQueries.list(ports.services, project.id)),
			queryClient.query(quotasQueries.team(ports.quotas, project.team.id)),
			queryClient.query(auditQueries.recent(ports.audit, project.id)),
		])
	},
	component: Home,
})

function Home() {
	return <ProjectHome project={Route.useRouteContext().project} />
}
