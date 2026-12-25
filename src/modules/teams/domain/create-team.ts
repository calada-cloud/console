import type { OrganizationId } from '#/shared/domain/identifiers'

/** A team starts with a project and someone in charge, so that it is never empty. */
export interface CreateTeam {
	readonly name: string
	readonly organization: OrganizationId
	readonly project: string
	/** The id of a person of the platform. */
	readonly owner: string
}

export type NamedField = 'team' | 'project'

export class TeamNameTaken extends Error {
	readonly kind = 'team-name-taken'

	constructor(readonly field: NamedField) {
		super()
	}
}
