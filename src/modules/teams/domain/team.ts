import type { Organization } from '#/modules/organizations/domain/organization'
import type { Person } from '#/modules/organizations/domain/people'
import type { ProjectId, TeamId } from '#/shared/domain/identifiers'

export const memberRoles = ['owner', 'developer', 'viewer'] as const

export type MemberRole = (typeof memberRoles)[number]

export interface Member extends Person {
	readonly role: MemberRole
}

export interface TeamProject {
	readonly id: ProjectId
	readonly name: string
}

export interface Team {
	readonly id: TeamId
	readonly name: string
	readonly organization: Organization
	/** Empty for a team that was imported. */
	readonly projects: readonly TeamProject[]
	readonly members: readonly Member[]
}

/** A team always keeps someone in charge. */
export class LastTeamOwner extends Error {
	readonly kind = 'last-team-owner'
}

/** A team is deleted once its projects have no service left, not even the data of a deleted one. */
export class TeamNotEmpty extends Error {
	readonly kind = 'team-not-empty'
}

export function isIn({ members }: Team, person: Person): boolean {
	return members.some(({ id }) => id === person.id)
}

export function isOwnedBy(
	{ members }: Team,
	person: Pick<Person, 'id'>,
): boolean {
	return members.some(({ id, role }) => id === person.id && role === 'owner')
}

export function isLedOnlyBy({ members }: Team, person: Person): boolean {
	const owners = members.filter(({ role }) => role === 'owner')
	return owners.length > 0 && owners.every(({ id }) => id === person.id)
}

export function teamOfProject(
	teams: readonly Team[],
	project: ProjectId,
): Team | undefined {
	return teams.find(({ projects }) => projects.some(({ id }) => id === project))
}
