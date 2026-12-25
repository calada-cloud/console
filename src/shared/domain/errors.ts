export class Forbidden extends Error {
	readonly kind = 'forbidden'
}

export class NotFound extends Error {
	readonly kind = 'not-found'
}

export class Unavailable extends Error {
	readonly kind = 'unavailable'
}

export type DomainError = Forbidden | NotFound | Unavailable

export function isDomainError(error: unknown): error is DomainError {
	return (
		error instanceof Forbidden ||
		error instanceof NotFound ||
		error instanceof Unavailable
	)
}
