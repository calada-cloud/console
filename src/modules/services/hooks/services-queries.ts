import { queryOptions } from '@tanstack/react-query'
import type { ProjectId, ServiceName } from '#/shared/domain/identifiers'
import type { ServicesPort } from '../domain/services.port'

const project = (id: ProjectId) => ['services', id] as const

export const servicesQueries = {
	project,
	list: (port: ServicesPort, id: ProjectId) =>
		queryOptions({
			queryKey: [...project(id), 'list'],
			queryFn: ({ signal }) => port.list(id, signal),
		}),
	details: (port: ServicesPort, id: ProjectId, name: ServiceName) =>
		queryOptions({
			queryKey: [...project(id), 'details', name],
			queryFn: ({ signal }) => port.get(id, name, signal),
		}),
}
