import type { MemberRole } from './team'

export interface SetMember {
	/** The id of a person of the platform. */
	readonly person: string
	readonly role: MemberRole
}
