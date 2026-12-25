import {
	useMutation,
	useQuery,
	useQueryClient,
	useSuspenseQuery,
} from '@tanstack/react-query'
import { usePorts } from '#/app/use-ports'
import { quotasQueries } from '#/modules/quotas/hooks/quotas-queries'
import { sessionQueries } from '#/modules/session/hooks/session-queries'
import type { TeamId } from '#/shared/domain/identifiers'
import type { AddMember } from '../domain/add-member'
import type { CreateTeam } from '../domain/create-team'
import { teamsQueries } from './teams-queries'

export function useTeams() {
	return useQuery(teamsQueries.list(usePorts().teams))
}

export function useTeam(team: TeamId) {
	return useQuery(teamsQueries.team(usePorts().teams, team))
}

/** The route loads the team first. */
export function useLoadedTeam(team: TeamId) {
	return useSuspenseQuery(teamsQueries.team(usePorts().teams, team)).data
}

/** A team comes with a project, so the session changes too. */
export function useCreateTeam() {
	const { teams, quotas, session } = usePorts()
	const queryClient = useQueryClient()

	return useMutation({
		mutationFn: (request: CreateTeam) => teams.create(request),
		onSuccess: async (created) => {
			queryClient.setQueryData(
				teamsQueries.team(teams, created.id).queryKey,
				created,
			)
			await Promise.all(
				[
					teamsQueries.list(teams).queryKey,
					quotasQueries.everyTeam(quotas).queryKey,
					sessionQueries.current(session).queryKey,
				].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
			)
		},
	})
}

export function useAddMember(team: TeamId) {
	const { teams } = usePorts()
	const queryClient = useQueryClient()

	return useMutation({
		mutationFn: (request: AddMember) => teams.addMember(team, request),
		onSuccess: async (changed) => {
			queryClient.setQueryData(teamsQueries.team(teams, team).queryKey, changed)
			await queryClient.invalidateQueries({
				queryKey: teamsQueries.list(teams).queryKey,
			})
		},
	})
}
