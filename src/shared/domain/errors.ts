export class Forbidden extends Error {
	readonly kind = 'forbidden'
}

export class NotFound extends Error {
	readonly kind = 'not-found'
}

/** The person signed in belongs to no organization. */
export class NoOrganization extends Error {
	readonly kind = 'no-organization'
}

export class Unavailable extends Error {
	readonly kind = 'unavailable'
}

export type DomainError = Forbidden | NotFound | NoOrganization | Unavailable

export function isDomainError(error: unknown): error is DomainError {
	return (
		error instanceof Forbidden ||
		error instanceof NotFound ||
		error instanceof NoOrganization ||
		error instanceof Unavailable
	)
}
