import { useQuery } from '@tanstack/react-query'
import { usePorts } from '#/app/use-ports'
import { platformQueries } from './platform-queries'

export function usePlatform() {
	return useQuery(platformQueries.current(usePorts().platform))
}
