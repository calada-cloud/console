import { createFileRoute } from '@tanstack/react-router'
import { type Category, parseCategory } from '#/modules/catalog/domain/catalog'
import { ServiceCatalog } from '#/modules/catalog/feature/service-catalog'
import { catalogQueries } from '#/modules/catalog/hooks/catalog-queries'

interface CatalogSearch {
	readonly search?: string | undefined
	readonly category?: Category | undefined
}

export const Route = createFileRoute('/projects/$project/create/')({
	validateSearch: ({
		search,
		category,
	}: Record<string, unknown>): CatalogSearch => ({
		search: typeof search === 'string' ? search : undefined,
		category: parseCategory(category),
	}),
	loader: ({ context: { ports, queryClient } }) => {
		void Promise.allSettled([
			queryClient.query(catalogQueries.list(ports.catalog)),
		])
	},
	head: () => ({ meta: [{ title: 'Créer un service · Calada' }] }),
	component: Catalog,
})

function Catalog() {
	const { search = '', category } = Route.useSearch()
	const navigate = Route.useNavigate()
	return (
		<ServiceCatalog
			project={Route.useRouteContext().project.id}
			filter={{ query: search, category }}
			onFilter={({ query, category }) =>
				navigate({
					search: { search: query || undefined, category },
					replace: true,
					resetScroll: false,
				})
			}
		/>
	)
}
