import * as v from 'valibot'
import { Unavailable } from '#/shared/domain/errors'

export interface Authentication {
	token(): Promise<string>
	renew(): Promise<never>
}

export interface Oidc extends Authentication {
	start(): Promise<void>
}

interface Options {
	readonly issuer: string
	readonly clientId: string
	readonly redirectUri: string
	readonly storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
	readonly browser: {
		href(): string
		assign(url: string): void
		replace(path: string): void
	}
	readonly fetch: typeof fetch
	readonly now: () => number
}

interface Tokens {
	readonly access: string
	readonly refresh: string | undefined
	readonly expiresAt: number
}

const expiryMargin = 30_000
const renewalWindow = 60_000
const renewedKey = 'calada.auth.renewed'
const pendingKey = (state: string) => `calada.auth.${state}`

const discoverySchema = v.object({
	authorization_endpoint: v.string(),
	token_endpoint: v.string(),
})

const tokenSchema = v.object({
	access_token: v.string(),
	expires_in: v.number(),
	refresh_token: v.optional(v.string()),
})

const pendingSchema = v.pipe(
	v.string(),
	v.parseJson(),
	v.object({ verifier: v.string(), returnTo: v.string() }),
)

export function createOidc({
	issuer,
	clientId,
	redirectUri,
	storage,
	browser,
	fetch: send,
	now,
}: Options): Oidc {
	let tokens: Tokens | undefined
	let failed = false
	let renewedUntil = 0
	let leaving: Promise<never> | undefined
	let refreshing: Promise<string> | undefined
	let discovered: Promise<v.InferOutput<typeof discoverySchema>> | undefined

	const readAnswer = async <T>(
		schema: v.GenericSchema<unknown, T>,
		url: string,
		init?: RequestInit,
	): Promise<T> => {
		try {
			const response = await send(url, init)
			if (!response.ok) throw new Unavailable()
			return v.parse(schema, await response.json())
		} catch {
			throw new Unavailable()
		}
	}

	const discover = () => {
		discovered ??= readAnswer(
			discoverySchema,
			`${issuer.replace(/\/$/, '')}/.well-known/openid-configuration`,
		).catch((error: unknown) => {
			discovered = undefined
			throw error
		})
		return discovered
	}

	const requestTokens = async (
		grant: Record<string, string>,
	): Promise<Tokens> => {
		const { token_endpoint } = await discover()
		const answer = await readAnswer(tokenSchema, token_endpoint, {
			method: 'POST',
			body: new URLSearchParams({ ...grant, client_id: clientId }),
		})
		return {
			access: answer.access_token,
			refresh: answer.refresh_token,
			expiresAt: now() + answer.expires_in * 1000,
		}
	}

	const redirect = async (renewing: boolean): Promise<never> => {
		const { authorization_endpoint } = await discover()
		const state = randomValue()
		const verifier = randomValue()
		const challenge = await challengeOf(verifier)
		const current = new URL(browser.href())
		storage.setItem(
			pendingKey(state),
			JSON.stringify({
				verifier,
				returnTo: `${current.pathname}${current.search}${current.hash}`,
			}),
		)
		if (renewing) storage.setItem(renewedKey, 'true')
		else storage.removeItem(renewedKey)
		const url = new URL(authorization_endpoint)
		for (const [name, value] of Object.entries({
			response_type: 'code',
			client_id: clientId,
			redirect_uri: redirectUri,
			scope: 'openid',
			state,
			code_challenge: challenge,
			code_challenge_method: 'S256',
		}))
			url.searchParams.set(name, value)
		browser.assign(url.href)
		return new Promise<never>(() => {})
	}

	const signIn = (renewing = false) => {
		leaving ??= redirect(renewing).catch((error: unknown) => {
			leaving = undefined
			throw error
		})
		return leaving
	}

	const refresh = async (refreshToken: string): Promise<string> => {
		try {
			const next = await requestTokens({
				grant_type: 'refresh_token',
				refresh_token: refreshToken,
			})
			tokens = { ...next, refresh: next.refresh ?? refreshToken }
			return next.access
		} catch {
			tokens = undefined
			return signIn()
		}
	}

	const takePending = (state: string | null) => {
		if (state === null) return undefined
		const stored = storage.getItem(pendingKey(state))
		storage.removeItem(pendingKey(state))
		const pending = v.safeParse(pendingSchema, stored)
		return pending.success ? pending.output : undefined
	}

	const safeReturn = (returnTo: string) => {
		if (!returnTo.startsWith('/') || returnTo.startsWith('//')) return '/'
		const callback = new URL(redirectUri)
		const target = new URL(returnTo, callback)
		return target.origin === callback.origin &&
			target.pathname !== callback.pathname
			? returnTo
			: '/'
	}

	const completeSignIn = async (query: URLSearchParams): Promise<string> => {
		const pending = takePending(query.get('state'))
		const code = query.get('code')
		if (query.has('error') || code === null || !pending) throw new Unavailable()
		tokens = await requestTokens({
			grant_type: 'authorization_code',
			code,
			redirect_uri: redirectUri,
			code_verifier: pending.verifier,
		})
		return safeReturn(pending.returnTo)
	}

	return {
		async start() {
			const current = new URL(browser.href())
			if (current.pathname !== new URL(redirectUri).pathname) return
			if (storage.getItem(renewedKey) !== null)
				renewedUntil = now() + renewalWindow
			storage.removeItem(renewedKey)
			try {
				browser.replace(await completeSignIn(current.searchParams))
			} catch {
				failed = true
				browser.replace('/')
			}
		},
		async token() {
			if (failed) {
				queueMicrotask(() => {
					failed = false
				})
				throw new Unavailable()
			}
			if (leaving) return leaving
			if (tokens && tokens.expiresAt - now() > expiryMargin)
				return tokens.access
			if (!tokens?.refresh) return signIn()
			refreshing ??= refresh(tokens.refresh).finally(() => {
				refreshing = undefined
			})
			return refreshing
		},
		async renew() {
			if (leaving) return leaving
			if (now() < renewedUntil) throw new Unavailable()
			tokens = undefined
			return signIn(true)
		},
	}
}

function randomValue(): string {
	return base64Url(crypto.getRandomValues(new Uint8Array(32)))
}

async function challengeOf(verifier: string): Promise<string> {
	const digest = await crypto.subtle.digest(
		'SHA-256',
		new TextEncoder().encode(verifier),
	)
	return base64Url(new Uint8Array(digest))
}

function base64Url(bytes: Uint8Array): string {
	return btoa(String.fromCharCode(...bytes))
		.replaceAll('+', '-')
		.replaceAll('/', '_')
		.replaceAll('=', '')
}
