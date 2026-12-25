import type { OrganizationId } from '#/shared/domain/identifiers'
import type { OrganizationDetails, OrganizationRole } from './organization'
import type { Person } from './people'

export interface SetMember {
	/** The id of a person of the platform. */
	readonly person: string
	readonly role: OrganizationRole
}

export interface OrganizationsPort {
	get(
		organization: OrganizationId,
		signal?: AbortSignal,
	): Promise<OrganizationDetails>
	/** Starts without team, member or quota. */
	create(name: string): Promise<OrganizationDetails>
	/** Gives back the organization with its new member. */
	addMember(
		organization: OrganizationId,
		request: SetMember,
	): Promise<OrganizationDetails>
	setRole(
		organization: OrganizationId,
		request: SetMember,
	): Promise<OrganizationDetails>
	/** Everyone on the platform, to choose from. */
	people(signal?: AbortSignal): Promise<readonly Person[]>
}
