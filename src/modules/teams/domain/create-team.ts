import type { OrganizationId } from '#/shared/domain/identifiers'
import { slugOf } from '#/shared/domain/identifiers'

/** A team starts with a project and someone in charge, so that it is never empty. */
export interface CreateTeam {
	readonly name: string
	readonly organization: OrganizationId | NewOrganization
	readonly project: string
	/** The id of a person of the platform. */
	readonly owner: string
}

export interface NewOrganization {
	readonly name: string
}

export type NamedField = 'organization' | 'team' | 'project'

export class TeamNameTaken extends Error {
	readonly kind = 'team-name-taken'

	constructor(readonly field: NamedField) {
		super()
	}
}

export type DisplayNameProblem = 'missing' | 'invalid'

export function displayNameProblem(
	name: string,
): DisplayNameProblem | undefined {
	if (name.trim() === '') return 'missing'
	return slugOf(name) ? undefined : 'invalid'
}
