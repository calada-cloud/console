import { useQuery } from '@tanstack/react-query'
import { usePorts } from '#/app/use-ports'
import type { ProjectId } from '#/shared/domain/identifiers'
import { availabilityOf } from '../domain/service'
import { servicesQueries } from './services-queries'

const startingRefreshInterval = 5_000

export function useServices(project: ProjectId) {
	return useQuery({
		...servicesQueries.list(usePorts().services, project),
		refetchInterval: ({ state }) =>
			state.data?.some(
				(service) => availabilityOf(service).state === 'starting',
			)
				? startingRefreshInterval
				: false,
	})
}
