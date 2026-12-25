import type { OrganizationId } from '#/shared/domain/identifiers'
import type { Person } from './people'

export interface Organization {
	readonly id: OrganizationId
	readonly name: string
}

/** The owners create its teams and invite people, the members only see it. */
export const organizationRoles = ['owner', 'member'] as const

export type OrganizationRole = (typeof organizationRoles)[number]

export interface OrganizationMember extends Person {
	readonly role: OrganizationRole
}

export interface OrganizationDetails extends Organization {
	readonly members: readonly OrganizationMember[]
}

export class OrganizationNameTaken extends Error {
	readonly kind = 'organization-name-taken'
}

export function hasOwner({ members }: OrganizationDetails): boolean {
	return members.some(({ role }) => role === 'owner')
}

/** The owners first, then by name. */
export function orderedMembers({
	members,
}: OrganizationDetails): readonly OrganizationMember[] {
	return members.toSorted(
		(a, b) =>
			organizationRoles.indexOf(a.role) - organizationRoles.indexOf(b.role) ||
			a.name.localeCompare(b.name),
	)
}

/** Nobody changes their own role, so that an owner does not lock themselves out. */
export function canChangeRole(
	{ id }: OrganizationMember,
	signedIn: Person,
): boolean {
	return id !== signedIn.id
}
