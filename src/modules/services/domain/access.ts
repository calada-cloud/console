export const accessRoles = ['read', 'write', 'admin'] as const

export type AccessRole = (typeof accessRoles)[number]

export interface Beneficiary {
	readonly kind: 'application' | 'member'
	readonly id: string
	readonly name: string
}

export interface Grant {
	readonly beneficiary: Beneficiary
	readonly role: AccessRole
	readonly lastUsedAt?: Date
}

export function withoutAccess(
	candidates: readonly Beneficiary[],
	access: readonly Grant[],
): readonly Beneficiary[] {
	return candidates.filter(
		(candidate) =>
			!access.some(({ beneficiary }) => isSame(beneficiary, candidate)),
	)
}

/** One grant per beneficiary: a new one replaces the old role. */
export function withGrant(
	access: readonly Grant[],
	granted: Grant,
): readonly Grant[] {
	return [
		...access.filter(
			({ beneficiary }) => !isSame(beneficiary, granted.beneficiary),
		),
		granted,
	]
}

function isSame(a: Beneficiary, b: Beneficiary): boolean {
	return a.kind === b.kind && a.id === b.id
}
