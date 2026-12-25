import { useQuery } from '@tanstack/react-query'
import { usePorts } from '#/app/use-ports'
import type { ProjectId } from '#/shared/domain/identifiers'
import { servicesQueries } from './services-queries'

export function useServices(project: ProjectId) {
	return useQuery(servicesQueries.list(usePorts().services, project))
}
