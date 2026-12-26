import { afterEach, describe, expect, it, vi } from 'vitest'
import {
	createHttpClient,
	InvalidResponse,
} from '#/shared/adapters/http-client'
import { Forbidden, NotFound, Unavailable } from '#/shared/domain/errors'
import { organizationId, projectId } from '#/shared/domain/identifiers'
import { parseBytes } from '#/shared/domain/resources'
import type { AuditFilter } from '../domain/audit.port'
import { parseQuery } from '../domain/audit-query'
import { describeAuditPort } from './audit-port.contract'
import { createHttpAudit } from './http-audit'
import {
	createFakeAuditApi,
	type FakeEntry,
	fakeEntry,
	quotaUpdate,
	refusedCreation,
} from './testing/fake-audit-api'

type Options = Omit<Parameters<typeof createHttpAudit>[0], 'http'>

function auditOn(fetch: typeof globalThis.fetch, options: Options = {}) {
	const http = createHttpClient({
		baseUrl: 'http://api.test',
		authentication: {
			token: async () => 't',
			renew: () => Promise.reject(new Error('renew')),
		},
		fetch,
	})
	return createHttpAudit({ http, ...options })
}

const filterOf = (query: string): AuditFilter => ({
	query: parseQuery(query),
	period: '7d',
})

async function read(entry: object) {
	const [first] = await auditOn(async () =>
		Response.json({ items: [entry], nextCursor: null }),
	).latest()
	return first
}

const answering =
	(status: number, code: string): typeof fetch =>
	async () =>
		Response.json({ code, message: code, status, details: {} }, { status })

const often = (task: () => void) => {
	const timer = setInterval(task, 5)
	return () => clearInterval(timer)
}

describeAuditPort('http', () => {
	const api = createFakeAuditApi()
	let added = 0
	return {
		port: auditOn(api.fetch, { schedule: often }),
		project: projectId('boutique'),
		act: async () => {
			added += 1
			api.add(fakeEntry(`evt_new_${added}`, 0))
		},
	}
})

afterEach(() => {
	vi.useRealTimers()
})

describe('http audit: entries', () => {
	it('reads a creation refused for its size', async () => {
		expect(await read(refusedCreation)).toEqual({
			id: 'evt_01jfy2m8r4',
			at: new Date('2026-12-25T08:48:03.120Z'),
			actor: { name: 'Tom Nguyen' },
			organization: { id: 'exemple', name: 'Exemple' },
			team: 'Produit web',
			action: 'db.create',
			outcome: 'refused',
			reason: 'maximum',
			service: 'stats-db',
			serviceKind: 'db',
			maximum: { resource: 'memory', amount: parseBytes('16Gi') },
		})
	})

	it('reads a change of quota', async () => {
		expect(await read(quotaUpdate)).toEqual({
			id: 'evt_01jfx9d2k7',
			at: new Date('2026-12-24T15:10:08.004Z'),
			actor: { name: 'Samira Benali' },
			organization: { id: 'exemple', name: 'Exemple' },
			team: 'Données',
			action: 'quota.update',
			outcome: 'allowed',
		})
	})

	it('keeps an action it does not know', async () => {
		expect(
			await read({ ...quotaUpdate, action: 'gpu.lend', organization: null }),
		).toEqual({
			id: 'evt_01jfx9d2k7',
			at: new Date('2026-12-24T15:10:08.004Z'),
			actor: { name: 'Samira Benali' },
			team: 'Données',
			action: 'other',
			contractAction: 'gpu.lend',
			outcome: 'allowed',
			resource: 'Données',
		})
	})

	it.each<[string, Partial<FakeEntry>, object]>([
		[
			'access.grant',
			{
				beneficiary: {
					kind: 'Application',
					id: 'boutique-api',
					name: 'boutique-api',
				},
				changes: [{ path: '/role', before: 'read', after: 'write' }],
			},
			{ beneficiary: 'boutique-api', role: 'write', service: 'boutique-db' },
		],
		[
			'member.set',
			{
				service: null,
				member: { id: 'e', name: 'Éric' },
				changes: [{ path: '/role', before: 'viewer', after: 'developer' }],
			},
			{ member: 'Éric', role: 'developer', previousRole: 'viewer' },
		],
		[
			'organization_member.set',
			{
				service: null,
				member: { id: 'e', name: 'Éric' },
				changes: [{ path: '/role', before: null, after: 'owner' }],
			},
			{ member: 'Éric', role: 'owner' },
		],
		[
			'organization.update',
			{
				service: null,
				changes: [{ path: '/name', before: 'Ancien', after: 'Exemple' }],
			},
			{ previousName: 'Ancien' },
		],
		['service.restore', {}, { action: 'db.restore' }],
	])('fills %s from the entry', async (action, changes, expected) => {
		expect(
			await read(fakeEntry('evt', 1, { action, ...changes })),
		).toMatchObject({ action, ...expected })
	})

	it.each<[string, Partial<FakeEntry>]>([
		['access.grant', {}],
		['access.revoke', {}],
		['member.set', { changes: [] }],
		['member.remove', {}],
		['organization.update', {}],
		['organization.delete', { organization: null }],
		['team.create', { team: null }],
		['service.create', { service: { kind: 'cache', name: 'sessions' } }],
		[
			'service.create',
			{
				outcome: 'refused',
				error: { code: 'maximum_exceeded', details: {} },
			},
		],
	])('does not invent what %s lacks (%#)', async (action, changes) => {
		expect(
			await read(fakeEntry('evt', 1, { action, ...changes })),
		).toMatchObject({ action: 'other', contractAction: action })
	})

	it('keeps the outcome and the code of what went wrong', async () => {
		expect(
			await read(
				fakeEntry('evt', 1, {
					action: 'service.delete',
					outcome: 'failed',
					error: { code: 'unavailable', details: {} },
				}),
			),
		).toMatchObject({
			action: 'other',
			outcome: 'failed',
			errorCode: 'unavailable',
			resource: 'boutique-db',
		})
	})

	it('ignores the fields it does not know', async () => {
		expect(
			await read({ ...quotaUpdate, address: '10.0.0.1' }),
		).not.toHaveProperty('address')
	})

	it.each([
		{ ...quotaUpdate, at: 'yesterday' },
		{ ...quotaUpdate, outcome: 'maybe' },
		{ ...quotaUpdate, actor: null },
		{ id: 'evt' },
	])('refuses an entry that does not match the schema (%#)', async (entry) => {
		await expect(read(entry)).rejects.toThrow(InvalidResponse)
	})

	it.each([
		[403, 'forbidden', Forbidden],
		[404, 'not_found', NotFound],
	])('says so when the API answers %d', async (status, code, expected) => {
		const port = auditOn(answering(status, code))

		await expect(port.latest()).rejects.toThrow(expected)
		await expect(port.summary(filterOf(''))).rejects.toThrow(expected)
		await expect(port.recent(projectId('boutique'))).rejects.toThrow(expected)
	})
})

describe('http audit: requests', () => {
	const north = organizationId('exemple')
	const asked = async (query: string, organization?: typeof north) => {
		const api = createFakeAuditApi()
		await auditOn(api.fetch).summary({ ...filterOf(query), organization })
		const [url] = api.requests
		return url
	}

	it('reads an organization through its own paths', async () => {
		const api = createFakeAuditApi()
		const port = auditOn(api.fetch)
		const filter = { ...filterOf(''), organization: north }

		await port.page(filter, {})
		await port.summary(filter)
		await port.every(filter)

		expect(new Set(api.requests.map(({ pathname }) => pathname))).toEqual(
			new Set([
				'/api/v1/organizations/exemple/audit-log',
				'/api/v1/organizations/exemple/audit-log-summary',
			]),
		)
	})

	it('writes the query with the words of the contract', async () => {
		const url = await asked(
			'gravite:attention gravite:erreur equipe:"Produit web" acteur:"Tom Nguyen" ressource:boutique-db organisation:exemple action:db.create action:quota.update léa db',
		)

		expect(url?.searchParams.getAll('outcome')).toEqual(['refused', 'failed'])
		expect(url?.searchParams.getAll('team')).toEqual(['Produit web'])
		expect(url?.searchParams.getAll('actor')).toEqual(['Tom Nguyen'])
		expect(url?.searchParams.getAll('resource')).toEqual(['boutique-db'])
		expect(url?.searchParams.getAll('organization')).toEqual(['exemple'])
		expect(url?.searchParams.getAll('action')).toEqual([
			'service.create',
			'quota.update',
		])
		expect(url?.searchParams.get('search')).toBe('léa db')
	})

	it('leaves the organization out of the paths of that organization', async () => {
		const url = await asked('organisation:Exemple', north)

		expect(url?.searchParams.has('organization')).toBe(false)
	})

	it.each([
		['type:données', undefined],
		['action:db.connect', undefined],
		['gravite:inconnue', undefined],
		['organisation:ailleurs', north],
	])(
		'finds nothing, without asking, for « %s »',
		async (query, organization) => {
			const api = createFakeAuditApi()
			const port = auditOn(api.fetch)
			const filter = { ...filterOf(query), organization }

			expect(await port.every(filter)).toEqual([])
			expect(await port.page(filter, {})).toEqual({
				entries: [],
				hasMore: false,
			})
			expect((await port.summary(filter)).total).toBe(0)
			port.follow(filter, { onEntry: vi.fn(), onLost: vi.fn() })()
			expect(api.requests).toEqual([])
		},
	)

	it('follows the cursors to the end', async () => {
		const api = createFakeAuditApi(
			Array.from({ length: 1_201 }, (_, index) =>
				fakeEntry(`evt_${index}`, index),
			),
		)

		const every = await auditOn(api.fetch).every(filterOf(''))

		expect(every).toHaveLength(1_201)
		expect(api.requests.map((url) => url.searchParams.get('cursor'))).toEqual([
			null,
			'after:evt_499',
			'after:evt_999',
		])
		expect(
			new Set(api.requests.map((url) => url.searchParams.get('from'))).size,
		).toBe(1)
	})

	it('goes on from an entry it has no cursor for', async () => {
		const port = auditOn(createFakeAuditApi().fetch)
		const every = await port.every(filterOf(''))

		const page = await port.page(filterOf(''), { after: every[149]?.id })

		expect(page.entries[0]).toEqual(every[150])
	})

	it('gives the first page when the entry to reach is not there', async () => {
		const port = auditOn(createFakeAuditApi().fetch)

		const page = await port.page(filterOf(''), { reach: 'evt_ailleurs' })

		expect(page.entries).toHaveLength(100)
		expect(page.hasMore).toBe(true)
	})

	it('counts the refusals of the last day by their codes', async () => {
		const refused = (code: string, index: number) =>
			fakeEntry(`evt_${index}`, index, {
				outcome: 'refused',
				error: { code, details: {} },
			})
		const api = createFakeAuditApi([
			...[
				'forbidden',
				'forbidden',
				'quota_exceeded',
				'maximum_exceeded',
				'capacity_exceeded',
				'last_owner',
			].map(refused),
			refused('forbidden', 25 * 60),
		])

		expect(await auditOn(api.fetch).refusals()).toEqual({
			access: 2,
			limits: 3,
		})
	})

	it('offers no category', async () => {
		const port = auditOn(createFakeAuditApi().fetch)

		const { facets } = await port.summary(filterOf(''))

		expect(port.filterable).not.toContain('category')
		expect(facets.map(({ field }) => field)).toEqual([
			'severity',
			'organization',
			'team',
			'actor',
			'resource',
		])
	})
})

describe('http audit: live', () => {
	const followed = async () => {
		vi.useFakeTimers()
		const api = createFakeAuditApi([fakeEntry('evt_old', 10)])
		let broken = false
		const port = auditOn((input, init) =>
			broken
				? Promise.reject(new TypeError('offline'))
				: api.fetch(input, init),
		)
		const onEntry = vi.fn()
		const onLost = vi.fn()
		const stop = port.follow({ query: parseQuery('') }, { onEntry, onLost })
		await vi.advanceTimersByTimeAsync(0)
		return {
			api,
			onEntry,
			onLost,
			stop,
			cut: () => {
				broken = true
			},
		}
	}
	const next = () => vi.advanceTimersByTimeAsync(5_000)

	it('tells each new entry once, oldest first', async () => {
		const { api, onEntry, onLost, stop } = await followed()
		api.add(fakeEntry('evt_1', 1))
		api.add(fakeEntry('evt_2', 0))

		await next()
		await next()

		expect(onEntry.mock.calls.map(([{ id }]) => id)).toEqual(['evt_1', 'evt_2'])
		expect(onLost).not.toHaveBeenCalled()
		stop()
	})

	it('reads further when more than a page arrived', async () => {
		const { api, onEntry, stop } = await followed()
		for (let index = 0; index < 150; index += 1)
			api.add(fakeEntry(`evt_${index}`, 5 - index / 100))

		await next()

		expect(onEntry).toHaveBeenCalledTimes(150)
		stop()
	})

	it('says once that the link is lost, and stops', async () => {
		const { onLost, cut } = await followed()
		cut()

		await next()
		await next()

		expect(onLost).toHaveBeenCalledOnce()
		expect(vi.getTimerCount()).toBe(0)
	})

	it('asks no more once stopped', async () => {
		const { api, onEntry, stop } = await followed()
		const before = api.requests.length
		stop()
		api.add(fakeEntry('evt_1', 0))

		await next()

		expect(api.requests).toHaveLength(before)
		expect(onEntry).not.toHaveBeenCalled()
		expect(vi.getTimerCount()).toBe(0)
	})

	it('is lost when the API does not answer at first', async () => {
		const onLost = vi.fn()
		const port = auditOn(() => Promise.reject(new TypeError('offline')))

		port.follow({ query: parseQuery('') }, { onEntry: vi.fn(), onLost })

		await vi.waitFor(() => expect(onLost).toHaveBeenCalledOnce())
		await expect(port.latest()).rejects.toThrow(Unavailable)
	})
})
