import { queryOptions } from '@tanstack/react-query'
import type { ProjectId } from '#/shared/domain/identifiers'
import type { ServicesPort } from '../domain/services.port'

export const servicesQueries = {
	list: (port: ServicesPort, project: ProjectId) =>
		queryOptions({
			queryKey: ['services', project, 'list'],
			queryFn: ({ signal }) => port.list(project, signal),
		}),
}
