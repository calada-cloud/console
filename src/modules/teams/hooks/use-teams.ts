import {
	useMutation,
	useQuery,
	useQueryClient,
	useSuspenseQuery,
} from '@tanstack/react-query'
import { usePorts } from '#/app/use-ports'
import { organizationsQueries } from '#/modules/organizations/hooks/organizations-queries'
import { quotasQueries } from '#/modules/quotas/hooks/quotas-queries'
import { sessionQueries } from '#/modules/session/hooks/session-queries'
import { useSession } from '#/modules/session/hooks/use-session'
import type { OrganizationId, TeamId } from '#/shared/domain/identifiers'
import type { CreateTeam } from '../domain/create-team'
import type { SetMember } from '../domain/set-member'
import type { Team } from '../domain/team'
import type { TeamsPort } from '../domain/teams.port'
import { teamsQueries } from './teams-queries'

export function useTeams() {
	return useQuery(teamsQueries.list(usePorts().teams))
}

export function useOrganizationTeams(organization: OrganizationId) {
	return useQuery(teamsQueries.ofOrganization(usePorts().teams, organization))
}

export function useTeam(team: TeamId) {
	return useQuery(teamsQueries.team(usePorts().teams, team))
}

/** The route loads the team first. */
export function useLoadedTeam(team: TeamId) {
	return useSuspenseQuery(teamsQueries.team(usePorts().teams, team)).data
}

/** A team comes with a project, so the session changes too. */
export function useCreateTeam(organization: OrganizationId) {
	const { teams, quotas, session } = usePorts()
	const queryClient = useQueryClient()
	const refreshMembership = useRefreshMembership(organization)

	return useMutation({
		mutationFn: (request: Omit<CreateTeam, 'organization'>) =>
			teams.create({ ...request, organization }),
		onSuccess: async (created) => {
			queryClient.setQueryData(
				teamsQueries.team(teams, created.id).queryKey,
				created,
			)
			await Promise.all([
				refreshMembership(),
				...[
					quotasQueries.ofOrganization(quotas, organization).queryKey,
					quotasQueries.everyOrganization(quotas).queryKey,
					sessionQueries.current(session).queryKey,
				].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
			])
		},
	})
}

export function useCreateProject({ id, organization }: Team) {
	const { teams, session } = usePorts()
	const queryClient = useQueryClient()
	const refreshMembership = useRefreshMembership(organization.id)

	return useMutation({
		mutationFn: (name: string) => teams.createProject(id, name),
		onSuccess: () =>
			Promise.all([
				refreshMembership(),
				...[
					teamsQueries.team(teams, id).queryKey,
					sessionQueries.current(session).queryKey,
				].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
			]),
	})
}

export function useAddMember(team: Team) {
	return useMemberChange(team, (teams, request) =>
		teams.addMember(team.id, request),
	)
}

export function useSetTeamRole(team: Team) {
	return useMemberChange(team, (teams, request) =>
		teams.setRole(team.id, request),
	)
}

export function useRemoveMember({ id }: Team) {
	const { teams } = usePorts()
	const queryClient = useQueryClient()
	const refreshOwnProjects = useRefreshOwnProjects()

	return useMutation({
		mutationFn: (person: string) => teams.removeMember(id, person),
		// The row must outlive the mutation: it holds the dialog that announces it.
		onSuccess: (_, person) => {
			void queryClient.invalidateQueries({ queryKey: teamsQueries.everyKey })
			void refreshOwnProjects(person)
		},
	})
}

/** Its page is left first: it could not load the team anymore. */
export function useDeleteTeam(
	{ id, organization }: Team,
	leave: () => Promise<void>,
) {
	const { teams, quotas, session } = usePorts()
	const queryClient = useQueryClient()
	const refreshMembership = useRefreshMembership(organization.id)

	return useMutation({
		mutationFn: () => teams.delete(id),
		onSuccess: async () => {
			await Promise.all([
				refreshMembership(),
				...[
					quotasQueries.ofOrganization(quotas, organization.id).queryKey,
					quotasQueries.everyOrganization(quotas).queryKey,
					sessionQueries.current(session).queryKey,
				].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
			])
			await leave()
			queryClient.removeQueries({
				queryKey: teamsQueries.team(teams, id).queryKey,
			})
		},
	})
}

function useMemberChange(
	{ id, organization }: Team,
	change: (teams: TeamsPort, request: SetMember) => Promise<Team>,
) {
	const { teams } = usePorts()
	const queryClient = useQueryClient()
	const refreshMembership = useRefreshMembership(organization.id)
	const refreshOwnProjects = useRefreshOwnProjects()

	return useMutation({
		mutationFn: (request: SetMember) => change(teams, request),
		onSuccess: async (changed, { person }) => {
			queryClient.setQueryData(teamsQueries.team(teams, id).queryKey, changed)
			await Promise.all([refreshMembership(), refreshOwnProjects(person)])
		},
	})
}

/** One sees the projects of one's teams. */
function useRefreshOwnProjects() {
	const { session } = usePorts()
	const { user } = useSession()
	const queryClient = useQueryClient()
	return async (person: string) => {
		if (person === user.id)
			await queryClient.invalidateQueries({
				queryKey: sessionQueries.current(session).queryKey,
			})
	}
}

/** Who joins a team joins its organization. */
function useRefreshMembership(organization: OrganizationId) {
	const { teams, organizations } = usePorts()
	const queryClient = useQueryClient()
	return () =>
		Promise.all(
			[
				teamsQueries.list(teams).queryKey,
				teamsQueries.ofOrganization(teams, organization).queryKey,
				organizationsQueries.details(organizations, organization).queryKey,
			].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
		)
}
