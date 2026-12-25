import { queryOptions } from '@tanstack/react-query'
import type { OrganizationId } from '#/shared/domain/identifiers'
import type { OrganizationsPort } from '../domain/organizations.port'

export const organizationsQueries = {
	details: (port: OrganizationsPort, organization: OrganizationId) =>
		queryOptions({
			queryKey: ['organizations', 'details', organization],
			queryFn: ({ signal }) => port.get(organization, signal),
		}),
	people: (port: OrganizationsPort) =>
		queryOptions({
			queryKey: ['organizations', 'people'],
			queryFn: ({ signal }) => port.people(signal),
		}),
}
