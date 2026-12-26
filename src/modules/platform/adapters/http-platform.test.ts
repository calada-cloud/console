import { describe, expect, it } from 'vitest'
import {
	createHttpClient,
	InvalidResponse,
} from '#/shared/adapters/http-client'
import { Forbidden, NotFound } from '#/shared/domain/errors'
import { noResources, parseResources } from '#/shared/domain/resources'
import { createHttpPlatform } from './http-platform'
import { describePlatformPort } from './platform-port.contract'
import {
	createFakePlatformApi,
	examplePlatform,
} from './testing/fake-platform-api'

function platformOn(fetch: typeof globalThis.fetch) {
	const http = createHttpClient({
		baseUrl: 'http://api.test',
		authentication: {
			token: async () => 't',
			renew: () => Promise.reject(new Error('renew')),
		},
		fetch,
	})
	return createHttpPlatform({ http })
}

const answering =
	(status: number, code: string): typeof fetch =>
	async () =>
		Response.json({ code, message: code, status, details: {} }, { status })

describePlatformPort('http', () => platformOn(createFakePlatformApi()))

describe('http platform', () => {
	it('reads the machines and the memory history', async () => {
		const { machines, memoryHistory } = await platformOn(
			createFakePlatformApi(),
		).get()

		expect(machines[1]).toEqual({
			name: 'lame-2',
			online: false,
			capacity: parseResources({
				cpu: '32',
				memory: '96Gi',
				storage: '5000Gi',
			}),
			used: noResources,
		})
		expect(memoryHistory[0]).toEqual({
			at: new Date('2026-12-24T00:00:00Z'),
			used: 40 * 1024,
		})
	})

	it('ignores the fields it does not know', async () => {
		const port = platformOn(
			createFakePlatformApi({ ...examplePlatform, region: 'nord' }),
		)

		expect(await port.get()).not.toHaveProperty('region')
	})

	it.each([
		[403, 'forbidden', Forbidden],
		[404, 'not_found', NotFound],
	])('says so when the API answers %d', async (status, code, failure) => {
		await expect(platformOn(answering(status, code)).get()).rejects.toThrow(
			failure,
		)
	})

	it.each([
		{ machines: [] },
		{ ...examplePlatform, memoryHistory: [{ at: 'yesterday', used: '1Gi' }] },
		{
			...examplePlatform,
			memoryHistory: [{ at: '2026-12-24T00:00:00Z', used: '12 Go' }],
		},
	])('refuses an answer that does not match the schema', async (answer) => {
		await expect(
			platformOn(createFakePlatformApi(answer)).get(),
		).rejects.toThrow(InvalidResponse)
	})

	it('stops when the request is aborted', async () => {
		await expect(
			platformOn(createFakePlatformApi()).get(AbortSignal.abort()),
		).rejects.toThrow('aborted')
	})
})
