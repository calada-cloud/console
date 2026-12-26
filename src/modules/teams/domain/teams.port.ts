import type { OrganizationId, TeamId } from '#/shared/domain/identifiers'
import type { CreateTeam } from './create-team'
import type { SetMember } from './set-member'
import type { Team, TeamProject } from './team'

export interface TeamsPort {
	/** Every team of the platform, for the infra team. */
	list(signal?: AbortSignal): Promise<readonly Team[]>
	ofOrganization(
		organization: OrganizationId,
		signal?: AbortSignal,
	): Promise<readonly Team[]>
	get(team: TeamId, signal?: AbortSignal): Promise<Team>
	create(request: CreateTeam): Promise<Team>
	createProject(team: TeamId, name: string): Promise<TeamProject>
	/** The person joins the organization too. Gives back the team. */
	addMember(team: TeamId, request: SetMember): Promise<Team>
	setRole(team: TeamId, request: SetMember): Promise<Team>
	/**
	 * The person stays in the organization, and keeps their accesses to services.
	 * Removing someone who is not a member succeeds.
	 */
	removeMember(team: TeamId, person: string): Promise<Team>
	/** Its empty projects go too, its members stay in the organization. */
	delete(team: TeamId): Promise<void>
}
