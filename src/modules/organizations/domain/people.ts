export interface Person {
	readonly id: string
	readonly name: string
}

export class AlreadyMember extends Error {
	readonly kind = 'already-member'
}

/** Who can still join a group. */
export function candidatesFor(
	members: readonly Person[],
	people: readonly Person[],
): readonly Person[] {
	const joined = new Set(members.map(({ id }) => id))
	return people.filter(({ id }) => !joined.has(id))
}

/** Each person once, by name. */
export function distinctPeople(people: readonly Person[]): readonly Person[] {
	const byId = new Map(people.map(({ id, name }) => [id, { id, name }]))
	return [...byId.values()].toSorted((a, b) => a.name.localeCompare(b.name))
}
