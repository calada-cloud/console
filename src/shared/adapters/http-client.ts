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

interface RequestOptions {
	readonly method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
	readonly path: string
	readonly body?: unknown
	readonly signal?: AbortSignal
}

export interface HttpClient {
	request<T>(
		options: RequestOptions & { readonly schema: v.GenericSchema<unknown, T> },
	): Promise<T>
	send(options: RequestOptions): Promise<void>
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

	const answerTo = async ({
		method = 'GET',
		path,
		body,
		signal,
	}: RequestOptions): Promise<string> => {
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
		return answer
	}

	return {
		async request({ schema, ...options }) {
			const result = v.safeParse(
				v.pipe(v.string(), v.parseJson(), schema),
				await answerTo(options),
			)
			if (!result.success) throw new InvalidResponse()
			return result.output
		},
		async send(options) {
			await answerTo(options)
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
