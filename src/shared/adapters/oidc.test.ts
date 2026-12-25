import { describe, expect, it, vi } from 'vitest'
import { Unavailable } from '#/shared/domain/errors'
import { createOidc } from './oidc'

const issuer = 'http://auth.test/realms/calada'
const redirectUri = 'http://console.test/callback'

function createWorld() {
	const stored = new Map<string, string>()
	const storage = {
		getItem: (key: string) => stored.get(key) ?? null,
		setItem: (key: string, value: string) => {
			stored.set(key, value)
		},
		removeItem: (key: string) => {
			stored.delete(key)
		},
	}
	let address = 'http://console.test/projects/boutique?tab=1#top'
	const browser = {
		href: () => address,
		assign: vi.fn((_url: string) => {}),
		replace: vi.fn((path: string) => {
			address = new URL(path, address).href
		}),
	}
	const exchanges: URLSearchParams[] = []
	const tokens = { expiresIn: 300, refreshFails: false }
	const send = vi.fn<typeof fetch>(async (input, init) => {
		if (String(input) === `${issuer}/.well-known/openid-configuration`)
			return Response.json({
				authorization_endpoint: `${issuer}/authorize`,
				token_endpoint: `${issuer}/token`,
			})
		const form = new URLSearchParams(String(init?.body))
		exchanges.push(form)
		if (tokens.refreshFails && form.get('grant_type') === 'refresh_token')
			return new Response('{}', { status: 400 })
		return Response.json({
			access_token: `access-${exchanges.length}`,
			refresh_token: `refresh-${exchanges.length}`,
			expires_in: tokens.expiresIn,
		})
	})
	let time = 1_000_000
	const load = () =>
		createOidc({
			issuer,
			clientId: 'calada-console',
			redirectUri,
			storage,
			browser,
			fetch: send,
			now: () => time,
		})
	const redirected = async (count = 1) => {
		await vi.waitFor(() => expect(browser.assign).toHaveBeenCalledTimes(count))
		return new URL(browser.assign.mock.calls[count - 1]?.[0] ?? '')
	}
	const comeBack = (query: string) => {
		address = `${redirectUri}?${query}`
	}
	const signIn = async () => {
		void load().token()
		const state = (await redirected()).searchParams.get('state')
		comeBack(`code=the-code&state=${state}`)
		const oidc = load()
		await oidc.start()
		return oidc
	}
	return {
		stored,
		browser,
		exchanges,
		tokens,
		load,
		redirected,
		comeBack,
		signIn,
		pass: (milliseconds: number) => {
			time += milliseconds
		},
	}
}

const challengeOf = async (verifier: string) => {
	const digest = await crypto.subtle.digest(
		'SHA-256',
		new TextEncoder().encode(verifier),
	)
	return Buffer.from(digest).toString('base64url')
}

describe('oidc', () => {
	it('sends the browser to sign in with PKCE when there is no token', async () => {
		const world = createWorld()

		void world.load().token()
		const url = await world.redirected()

		expect(`${url.origin}${url.pathname}`).toBe(`${issuer}/authorize`)
		expect(Object.fromEntries(url.searchParams)).toMatchObject({
			response_type: 'code',
			client_id: 'calada-console',
			redirect_uri: redirectUri,
			scope: 'openid',
			code_challenge_method: 'S256',
		})
		const state = url.searchParams.get('state')
		const entry = JSON.parse(world.stored.get(`calada.auth.${state}`) ?? '')
		expect(entry.returnTo).toBe('/projects/boutique?tab=1#top')
		expect(url.searchParams.get('code_challenge')).toBe(
			await challengeOf(entry.verifier),
		)
	})

	it('redirects only once for concurrent calls', async () => {
		const world = createWorld()
		const oidc = world.load()

		void oidc.token()
		void oidc.token()
		void oidc.renew()
		await world.redirected()
		await new Promise((resolve) => setTimeout(resolve, 20))

		expect(world.browser.assign).toHaveBeenCalledOnce()
	})

	it('exchanges the code and returns to the page, storing no token', async () => {
		const world = createWorld()
		void world.load().token()
		const state = (await world.redirected()).searchParams.get('state')
		const { verifier } = JSON.parse(
			world.stored.get(`calada.auth.${state}`) ?? '',
		)
		world.comeBack(`code=the-code&state=${state}`)
		const oidc = world.load()

		await oidc.start()

		expect(Object.fromEntries(world.exchanges[0] ?? [])).toEqual({
			grant_type: 'authorization_code',
			code: 'the-code',
			redirect_uri: redirectUri,
			client_id: 'calada-console',
			code_verifier: verifier,
		})
		expect(world.browser.replace).toHaveBeenCalledWith(
			'/projects/boutique?tab=1#top',
		)
		await expect(oidc.token()).resolves.toBe('access-1')
		expect([...world.stored.values()].join()).not.toContain('access-1')
		expect(world.stored.size).toBe(0)
	})

	it.each([
		['an unknown state', 'code=the-code&state=unknown'],
		['an error', 'error=access_denied&state=unknown'],
		['no code', 'state=unknown'],
	])('fails once after %s, then signs in again', async (_, query) => {
		const world = createWorld()
		world.comeBack(query)
		const oidc = world.load()

		await oidc.start()

		expect(world.exchanges).toHaveLength(0)
		expect(world.browser.replace).toHaveBeenCalledWith('/')
		const together = await Promise.allSettled([oidc.token(), oidc.token()])
		expect(together).toEqual([
			{ status: 'rejected', reason: expect.any(Unavailable) },
			{ status: 'rejected', reason: expect.any(Unavailable) },
		])
		expect(world.browser.assign).not.toHaveBeenCalled()
		void oidc.token()
		await world.redirected()
	})

	it.each([
		'//evil.example',
		'/\\evil.example',
		'https://evil.example',
		'/callback',
	])('does not return to %s', async (returnTo) => {
		const world = createWorld()
		world.stored.set(
			'calada.auth.known',
			JSON.stringify({ verifier: 'v', returnTo }),
		)
		world.comeBack('code=the-code&state=known')

		await world.load().start()

		expect(world.browser.replace).toHaveBeenCalledWith('/')
	})

	it('does nothing on another page', async () => {
		const world = createWorld()

		await world.load().start()

		expect(world.browser.replace).not.toHaveBeenCalled()
		expect(world.exchanges).toHaveLength(0)
	})

	it('refreshes a token about to expire once for concurrent calls', async () => {
		const world = createWorld()
		const oidc = await world.signIn()
		world.pass(280_000)

		const tokens = await Promise.all([oidc.token(), oidc.token()])

		expect(tokens).toEqual(['access-2', 'access-2'])
		expect(world.exchanges).toHaveLength(2)
		expect(Object.fromEntries(world.exchanges[1] ?? [])).toEqual({
			grant_type: 'refresh_token',
			refresh_token: 'refresh-1',
			client_id: 'calada-console',
		})
	})

	it('signs in again when the refresh fails', async () => {
		const world = createWorld()
		const oidc = await world.signIn()
		world.tokens.refreshFails = true
		world.pass(280_000)

		void oidc.token()

		await world.redirected(2)
	})

	it('renews by one sign-in, never a loop', async () => {
		const world = createWorld()
		const oidc = await world.signIn()

		void oidc.renew()
		const state = (await world.redirected(2)).searchParams.get('state')
		world.comeBack(`code=again&state=${state}`)
		const back = world.load()
		await back.start()

		await expect(back.renew()).rejects.toThrow(Unavailable)
		expect(world.browser.assign).toHaveBeenCalledTimes(2)
		expect(world.stored.size).toBe(0)
	})

	it('signs in again on a 401 that comes long after a renewal', async () => {
		const world = createWorld()
		const oidc = await world.signIn()
		void oidc.renew()
		const state = (await world.redirected(2)).searchParams.get('state')
		world.comeBack(`code=again&state=${state}`)
		const back = world.load()
		await back.start()
		world.pass(61_000)

		void back.renew()

		await world.redirected(3)
	})
})
