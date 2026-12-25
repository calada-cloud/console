import { queryOptions } from '@tanstack/react-query'
import type { ProjectId, ServiceName } from '#/shared/domain/identifiers'
import type { ServicesPort } from '../domain/services.port'

const project = (id: ProjectId) => ['services', id] as const

export const servicesQueries = {
	everywhere: (port: ServicesPort) =>
		queryOptions({
			queryKey: ['every-service'],
			queryFn: ({ signal }) => port.everywhere(signal),
		}),
	project,
	list: (port: ServicesPort, id: ProjectId) =>
		queryOptions({
			queryKey: [...project(id), 'list'],
			queryFn: ({ signal }) => port.list(id, signal),
		}),
	deleted: (port: ServicesPort, id: ProjectId) =>
		queryOptions({
			queryKey: [...project(id), 'deleted'],
			queryFn: ({ signal }) => port.listDeleted(id, signal),
		}),
	details: (port: ServicesPort, id: ProjectId, name: ServiceName) =>
		queryOptions({
			queryKey: [...project(id), 'details', name],
			queryFn: ({ signal }) => port.get(id, name, signal),
		}),
}
