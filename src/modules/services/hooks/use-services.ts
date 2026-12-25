import { useQuery, useSuspenseQuery } from '@tanstack/react-query'
import { usePorts } from '#/app/use-ports'
import type { ProjectId, ServiceName } from '#/shared/domain/identifiers'
import { availabilityOf, type Service } from '../domain/service'
import { servicesQueries } from './services-queries'

const startingRefreshInterval = 5_000

export function useServices(project: ProjectId) {
	return useQuery({
		...servicesQueries.list(usePorts().services, project),
		refetchInterval: ({ state }) => refreshInterval(state.data ?? []),
	})
}

export function useServicesEverywhere() {
	return useQuery(servicesQueries.everywhere(usePorts().services))
}

/** The route loads the service first. */
export function useService(project: ProjectId, name: ServiceName) {
	return useSuspenseQuery({
		...servicesQueries.details(usePorts().services, project, name),
		refetchInterval: ({ state }) =>
			refreshInterval(state.data ? [state.data.service] : []),
	})
}

function refreshInterval(services: readonly Service[]): number | false {
	return services.some(
		(service) => availabilityOf(service).state === 'starting',
	)
		? startingRefreshInterval
		: false
}
