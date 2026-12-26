import {
	queryOptions,
	useQueries,
	useQuery,
	useSuspenseQuery,
} from '@tanstack/react-query'
import { usePorts } from '#/app/use-ports'
import type { ProjectId, ServiceName } from '#/shared/domain/identifiers'
import { availabilityOf, type Service } from '../domain/service'
import { awaitsAccess } from '../domain/service-details'
import type { ServicesPort } from '../domain/services.port'
import { servicesQueries } from './services-queries'

const changingRefreshInterval = 5_000

export function useServices(project: ProjectId) {
	return useQuery(refreshedList(usePorts().services, project))
}

export function useDeletedServices(project: ProjectId) {
	return useQuery(servicesQueries.deleted(usePorts().services, project))
}

/** For the parts of the console that stay when no project is open. */
export function useOpenServices(
	project: ProjectId | undefined,
): readonly Service[] | undefined {
	const { services: port } = usePorts()
	const [services] = useQueries({
		queries: (project ? [project] : []).map((id) => refreshedList(port, id)),
	})
	return services?.data
}

function refreshedList(port: ServicesPort, project: ProjectId) {
	return queryOptions({
		...servicesQueries.list(port, project),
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
			state.data && awaitsAccess(state.data)
				? changingRefreshInterval
				: refreshInterval(state.data ? [state.data.service] : []),
	})
}

function refreshInterval(services: readonly Service[]): number | false {
	return services.some(
		(service) => availabilityOf(service).state === 'starting',
	)
		? changingRefreshInterval
		: false
}
