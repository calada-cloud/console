import * as v from 'valibot'
import { Forbidden, NotFound, Unavailable } from '#/shared/domain/errors'
import type { Authentication } from './oidc'

export class ApiFailure extends Error {
	readonly kind = 'api-failure'

	constructor(
		readonly code: string,
		message: string,
		readonly details: unknown,
	) {
		super(message)
	}
}

export class InvalidResponse extends Error {
	readonly kind = 'invalid-response'
}

export interface HttpClient {
	request<T>(options: {
		method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
		path: string
		body?: unknown
		schema: v.GenericSchema<unknown, T>
		signal?: AbortSignal
	}): Promise<T>
}

const errorSchema = v.object({
	code: v.string(),
	message: v.string(),
	details: v.optional(v.unknown()),
})

export function createHttpClient({
	baseUrl,
	authentication,
	fetch: send,
}: {
	baseUrl: string
	authentication: Authentication
	fetch: typeof fetch
}): HttpClient {
	const root = `${baseUrl.replace(/\/$/, '')}/api/v1`

	return {
		async request({ method = 'GET', path, body, schema, signal }) {
			const headers = new Headers({
				Authorization: `Bearer ${await authentication.token()}`,
			})
			const init: RequestInit = { method, headers }
			if (body !== undefined) {
				headers.set('Content-Type', 'application/json')
				init.body = JSON.stringify(body)
			}
			if (signal) init.signal = signal

			const response = await send(`${root}${path}`, init).catch(unreachable)
			if (response.status === 401) return authentication.renew()

			const answer = await response.text().catch(unreachable)
			if (!response.ok) throw failureOf(response.status, answer)

			const result = v.safeParse(
				v.pipe(v.string(), v.parseJson(), schema),
				answer,
			)
			if (!result.success) throw new InvalidResponse()
			return result.output
		},
	}
}

function unreachable(error: unknown): never {
	if (error instanceof TypeError) throw new Unavailable()
	throw error
}

function failureOf(status: number, answer: string): Error {
	const body = v.safeParse(
		v.pipe(v.string(), v.parseJson(), errorSchema),
		answer,
	)
	if (status >= 500 || !body.success) return new Unavailable()
	const { code, message, details } = body.output
	switch (code) {
		case 'forbidden':
			return new Forbidden()
		case 'not_found':
			return new NotFound()
		case 'unavailable':
		case 'internal':
			return new Unavailable()
		default:
			return new ApiFailure(code, message, details)
	}
}
