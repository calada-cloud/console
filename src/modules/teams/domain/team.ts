import type { Organization } from '#/modules/session/domain/session'
import type { ProjectId, TeamId } from '#/shared/domain/identifiers'

export const memberRoles = ['owner', 'developer', 'viewer'] as const

export type MemberRole = (typeof memberRoles)[number]

export interface Person {
	readonly id: string
	readonly name: string
}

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

export function peopleOf(teams: readonly Team[]): readonly Person[] {
	const byId = new Map(
		teams
			.flatMap(({ members }) => members)
			.map(({ id, name }) => [id, { id, name }]),
	)
	return [...byId.values()].toSorted((a, b) => a.name.localeCompare(b.name))
}

export function organizationsOf(
	teams: readonly Team[],
): readonly Organization[] {
	return [
		...new Map(
			teams.map(({ organization }) => [organization.id, organization]),
		).values(),
	]
}

export function teamOfProject(
	teams: readonly Team[],
	project: ProjectId,
): Team | undefined {
	return teams.find(({ projects }) => projects.some(({ id }) => id === project))
}
