import type { OrganizationId, TeamId } from '#/shared/domain/identifiers'
import type { AddMember } from './add-member'
import type { CreateTeam } from './create-team'
import type { Team } from './team'

export interface TeamsPort {
	/** Every team of the platform, for the infra team. */
	list(signal?: AbortSignal): Promise<readonly Team[]>
	ofOrganization(
		organization: OrganizationId,
		signal?: AbortSignal,
	): Promise<readonly Team[]>
	get(team: TeamId, signal?: AbortSignal): Promise<Team>
	create(request: CreateTeam): Promise<Team>
	/** The person joins the organization too. Gives back the team. */
	addMember(team: TeamId, request: AddMember): Promise<Team>
}
