import type { Organization } from '#/modules/organizations/domain/organization'
import type { Person } from '#/modules/organizations/domain/people'
import type { ProjectId, TeamId } from '#/shared/domain/identifiers'

export const memberRoles = ['owner', 'developer', 'viewer'] as const

export type MemberRole = (typeof memberRoles)[number]

export interface Member extends Person {
	/** How the company calls the role. */
	readonly title: string
	readonly role: MemberRole
}

export interface Team {
	readonly id: TeamId
	readonly name: string
	readonly organization: Organization
	readonly projects: readonly {
		readonly id: ProjectId
		readonly name: string
	}[]
	readonly members: readonly Member[]
}

export function isIn({ members }: Team, person: Person): boolean {
	return members.some(({ id }) => id === person.id)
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
