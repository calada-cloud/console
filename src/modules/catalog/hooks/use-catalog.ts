import { useQuery } from '@tanstack/react-query'
import { usePorts } from '#/app/use-ports'
import { catalogQueries } from './catalog-queries'

export function useCatalog() {
	return useQuery(catalogQueries.list(usePorts().catalog))
}
