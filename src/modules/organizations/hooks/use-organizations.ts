import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { usePorts } from '#/app/use-ports'
import { quotasQueries } from '#/modules/quotas/hooks/quotas-queries'
import { sessionQueries } from '#/modules/session/hooks/session-queries'
import { teamsQueries } from '#/modules/teams/hooks/teams-queries'
import type { OrganizationId } from '#/shared/domain/identifiers'
import type { OrganizationDetails } from '../domain/organization'
import type { SetMember } from '../domain/organizations.port'
import { organizationsQueries } from './organizations-queries'

export function useOrganization(organization: OrganizationId) {
	return useQuery(
		organizationsQueries.details(usePorts().organizations, organization),
	)
}

export function usePeople() {
	return useQuery(organizationsQueries.people(usePorts().organizations))
}

export function useCreateOrganization() {
	const { organizations, quotas, session } = usePorts()
	const queryClient = useQueryClient()
	const store = useStoreOrganization()

	return useMutation({
		mutationFn: (name: string) => organizations.create(name),
		onSuccess: async (created) => {
			store(created)
			await Promise.all(
				[
					sessionQueries.current(session).queryKey,
					quotasQueries.everyOrganization(quotas).queryKey,
				].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
			)
		},
	})
}

/** The teams and the session say the name too. */
export function useRenameOrganization(organization: OrganizationId) {
	const { organizations, session } = usePorts()
	const queryClient = useQueryClient()
	const store = useStoreOrganization()

	return useMutation({
		mutationFn: (name: string) => organizations.rename(organization, name),
		onSuccess: async (renamed) => {
			store(renamed)
			await Promise.all(
				[sessionQueries.current(session).queryKey, teamsQueries.everyKey].map(
					(queryKey) => queryClient.invalidateQueries({ queryKey }),
				),
			)
		},
	})
}

export function useDeleteOrganization() {
	const { organizations, quotas, session } = usePorts()
	const queryClient = useQueryClient()

	return useMutation({
		mutationFn: (organization: OrganizationId) =>
			organizations.delete(organization),
		onSuccess: () =>
			Promise.all(
				[
					sessionQueries.current(session).queryKey,
					quotasQueries.everyOrganization(quotas).queryKey,
				].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
			),
	})
}

/** The person leaves the teams too. */
export function useRemoveMember(organization: OrganizationId) {
	const { organizations } = usePorts()
	const queryClient = useQueryClient()

	return useMutation({
		mutationFn: (person: string) =>
			organizations.removeMember(organization, person),
		// The row must outlive the mutation: it holds the dialog that announces it.
		onSuccess: () => {
			for (const queryKey of [
				organizationsQueries.details(organizations, organization).queryKey,
				teamsQueries.everyKey,
			])
				void queryClient.invalidateQueries({ queryKey })
		},
	})
}

export function useAddOrganizationMember(organization: OrganizationId) {
	const { organizations } = usePorts()
	return useMutation({
		mutationFn: (request: SetMember) =>
			organizations.addMember(organization, request),
		onSuccess: useStoreOrganization(),
	})
}

export function useSetRole(organization: OrganizationId) {
	const { organizations } = usePorts()
	return useMutation({
		mutationFn: (request: SetMember) =>
			organizations.setRole(organization, request),
		onSuccess: useStoreOrganization(),
	})
}

function useStoreOrganization() {
	const { organizations } = usePorts()
	const queryClient = useQueryClient()
	return (changed: OrganizationDetails) => {
		queryClient.setQueryData(
			organizationsQueries.details(organizations, changed.id).queryKey,
			changed,
		)
	}
}
