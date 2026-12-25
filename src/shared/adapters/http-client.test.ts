import * as v from 'valibot'
import { describe, expect, it, vi } from 'vitest'
import { Forbidden, NotFound, Unavailable } from '#/shared/domain/errors'
import { ApiFailure, createHttpClient, InvalidResponse } from './http-client'

const schema = v.object({ name: v.string() })

function clientAnswering(answer: typeof fetch, baseUrl = 'http://api.test/') {
	const send = vi.fn(answer)
	const renew = vi.fn(() => Promise.reject(new Unavailable('renewed')))
	const client = createHttpClient({
		baseUrl,
		authentication: { token: async () => 'secret', renew },
		fetch: send,
	})
	return { client, send, renew }
}

const failing = (status: number, code: string) => async () =>
	Response.json(
		{ code, message: `Refused: ${code}`, status, details: { limit: 1 } },
		{ status },
	)

describe('http client', () => {
	it('sends the token and the body to the API', async () => {
		const { client, send } = clientAnswering(async () =>
			Response.json({ name: 'Boutique' }),
		)

		await client.request({
			method: 'POST',
			path: '/projects',
			body: { name: 'Boutique' },
			schema,
		})

		const [url, init] = send.mock.calls[0] ?? []
		expect(url).toBe('http://api.test/api/v1/projects')
		expect(init?.method).toBe('POST')
		expect(init?.body).toBe('{"name":"Boutique"}')
		const headers = new Headers(init?.headers)
		expect(headers.get('Authorization')).toBe('Bearer secret')
		expect(headers.get('Content-Type')).toBe('application/json')
	})

	it('sends a change that answers no body', async () => {
		const { client, send } = clientAnswering(
			async () => new Response(null, { status: 204 }),
		)

		await expect(
			client.send({ method: 'DELETE', path: '/projects/boutique' }),
		).resolves.toBeUndefined()
		expect(send.mock.calls[0]?.[1]?.method).toBe('DELETE')
	})

	it('translates the errors of a change that answers no body', async () => {
		const { client } = clientAnswering(failing(404, 'not_found'))

		await expect(
			client.send({ method: 'DELETE', path: '/projects/unknown' }),
		).rejects.toThrow(NotFound)
	})

	it('ignores unknown fields', async () => {
		const { client } = clientAnswering(async () =>
			Response.json({ name: 'Boutique', added: true }),
		)

		await expect(client.request({ path: '/p', schema })).resolves.toEqual({
			name: 'Boutique',
		})
	})

	it.each([
		['a missing field', '{}'],
		['no JSON', '<html>'],
	])('rejects a success body with %s', async (_, body) => {
		const { client } = clientAnswering(async () => new Response(body))

		await expect(client.request({ path: '/p', schema })).rejects.toThrow(
			InvalidResponse,
		)
	})

	it.each([
		[403, 'forbidden', Forbidden],
		[404, 'not_found', NotFound],
		[503, 'unavailable', Unavailable],
		[500, 'internal', Unavailable],
		[502, 'name_taken', Unavailable],
	])('turns %s %s into a domain error', async (status, code, error) => {
		const { client } = clientAnswering(failing(status, code))

		await expect(client.request({ path: '/p', schema })).rejects.toThrow(error)
	})

	it('keeps the code, message and details of the other errors', async () => {
		const { client } = clientAnswering(failing(409, 'name_taken'))
		const request = client.request({ path: '/p', schema })

		await expect(request).rejects.toThrow(ApiFailure)
		await expect(request).rejects.toMatchObject({
			code: 'name_taken',
			message: 'Refused: name_taken',
			details: { limit: 1 },
		})
	})

	it.each([
		[
			'an unreadable error body',
			async () => new Response('<html>', { status: 409 }),
		],
		[
			'a network failure',
			async () => {
				throw new TypeError('Failed to fetch')
			},
		],
	])('is unavailable on %s', async (_, answer) => {
		const { client } = clientAnswering(answer)

		await expect(client.request({ path: '/p', schema })).rejects.toThrow(
			Unavailable,
		)
	})

	it('renews the sign-in on a 401', async () => {
		const { client, renew } = clientAnswering(failing(401, 'unauthenticated'))

		await expect(client.request({ path: '/p', schema })).rejects.toThrow(
			'renewed',
		)
		expect(renew).toHaveBeenCalledOnce()
	})

	it('leaves the abort error of fetch untouched', async () => {
		const abort = new DOMException('This operation was aborted', 'AbortError')
		const { client } = clientAnswering(async () => {
			throw abort
		})

		await expect(client.request({ path: '/p', schema })).rejects.toBe(abort)
	})
})
