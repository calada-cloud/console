import type { MemberRole } from './team'

export interface AddMember {
	/** The id of a person of the platform. */
	readonly person: string
	readonly role: MemberRole
}
