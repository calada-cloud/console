import { createFileRoute } from '@tanstack/react-router'
import { findAvailable } from '#/modules/catalog/domain/catalog'
import { ConfigureService } from '#/modules/catalog/feature/configure-service'
import { catalogQueries } from '#/modules/catalog/hooks/catalog-queries'
import { ConfigurationSkeleton } from '#/modules/catalog/ui/configuration-skeleton'
import { quotasQueries } from '#/modules/quotas/hooks/quotas-queries'

export const Route = createFileRoute('/projects/$project/create/$service')({
	loader: async ({ context: { ports, project, queryClient }, params }) => {
		void Promise.allSettled([
			queryClient.query(quotasQueries.team(ports.quotas, project.team.id)),
		])
		const catalog = await queryClient.query(catalogQueries.list(ports.catalog))
		return { entry: findAvailable(catalog, params.service) }
	},
	head: ({ loaderData }) => ({
		meta: [
			{
				title: `${loaderData?.entry.title ?? 'Configurer un service'} · Calada`,
			},
		],
	}),
	pendingComponent: ConfigurationSkeleton,
	component: Configure,
})

function Configure() {
	return (
		<ConfigureService
			project={Route.useRouteContext().project}
			entry={Route.useLoaderData().entry}
		/>
	)
}
