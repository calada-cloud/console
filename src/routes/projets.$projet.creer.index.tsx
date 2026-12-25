import { createFileRoute } from '@tanstack/react-router'
import { type Category, parseCategory } from '#/modules/catalog/domain/catalog'
import { ServiceCatalog } from '#/modules/catalog/feature/service-catalog'
import { catalogQueries } from '#/modules/catalog/hooks/catalog-queries'

interface CatalogSearch {
	readonly recherche?: string | undefined
	readonly categorie?: Category | undefined
}

export const Route = createFileRoute('/projets/$projet/creer/')({
	validateSearch: ({
		recherche,
		categorie,
	}: Record<string, unknown>): CatalogSearch => ({
		recherche: typeof recherche === 'string' ? recherche : undefined,
		categorie: parseCategory(categorie),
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
	const { recherche = '', categorie } = Route.useSearch()
	const navigate = Route.useNavigate()
	return (
		<ServiceCatalog
			project={Route.useRouteContext().project.id}
			filter={{ query: recherche, category: categorie }}
			onFilter={({ query, category }) =>
				navigate({
					search: { recherche: query || undefined, categorie: category },
					replace: true,
					resetScroll: false,
				})
			}
		/>
	)
}
