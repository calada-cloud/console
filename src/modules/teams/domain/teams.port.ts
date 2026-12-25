import type { TeamId } from '#/shared/domain/identifiers'
import type { AddMember } from './add-member'
import type { CreateTeam } from './create-team'
import type { Team } from './team'

export interface TeamsPort {
	/** Every team of the platform, for the infra team. */
	list(signal?: AbortSignal): Promise<readonly Team[]>
	get(team: TeamId, signal?: AbortSignal): Promise<Team>
	create(request: CreateTeam): Promise<Team>
	/** Gives back the team with its new member. */
	addMember(team: TeamId, request: AddMember): Promise<Team>
}
