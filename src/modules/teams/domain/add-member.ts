import { type MemberRole, type Person, peopleOf, type Team } from './team'

export interface AddMember {
	/** The id of a person of the platform. */
	readonly person: string
	readonly role: MemberRole
}

export class AlreadyMember extends Error {
	readonly kind = 'already-member'
}

/** The people of the other teams who are not in this one yet. */
export function candidatesFor(
	team: Pick<Team, 'members'>,
	teams: readonly Team[],
): readonly Person[] {
	const members = new Set(team.members.map(({ id }) => id))
	return peopleOf(teams).filter(({ id }) => !members.has(id))
}
