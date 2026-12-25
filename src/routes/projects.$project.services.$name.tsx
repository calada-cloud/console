import { createFileRoute } from '@tanstack/react-router'
import { catalogQueries } from '#/modules/catalog/hooks/catalog-queries'
import { ServicePage } from '#/modules/services/feature/service-page'
import { servicesQueries } from '#/modules/services/hooks/services-queries'
import { ServicePageSkeleton } from '#/modules/services/ui/service-page-skeleton'
import { teamsQueries } from '#/modules/teams/hooks/teams-queries'
import { NotFound } from '#/shared/domain/errors'
import { parseServiceName } from '#/shared/domain/identifiers'

export const Route = createFileRoute('/projects/$project/services/$name')({
	loader: async ({ context: { ports, project, queryClient }, params }) => {
		const name = parseServiceName(params.name)
		if (!name) throw new NotFound()
		void Promise.allSettled([
			queryClient.query(catalogQueries.list(ports.catalog)),
			queryClient.query(teamsQueries.members(ports.teams, project.team.id)),
		])
		await queryClient.query(
			servicesQueries.details(ports.services, project.id, name),
		)
		return { name }
	},
	head: ({ params }) => ({ meta: [{ title: `${params.name} · Calada` }] }),
	pendingComponent: ServicePageSkeleton,
	component: Service,
})

function Service() {
	const { name } = Route.useLoaderData()
	return (
		<ServicePage
			key={name}
			project={Route.useRouteContext().project}
			name={name}
		/>
	)
}
