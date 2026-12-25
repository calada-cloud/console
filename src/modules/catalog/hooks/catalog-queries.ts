import { queryOptions } from '@tanstack/react-query'
import type { CatalogPort } from '../domain/catalog.port'

export const catalogQueries = {
	list: (port: CatalogPort) =>
		queryOptions({
			queryKey: ['catalog', 'list'],
			queryFn: ({ signal }) => port.list(signal),
			staleTime: 5 * 60_000,
		}),
}
