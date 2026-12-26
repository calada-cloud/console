import { describe, expect, it, vi } from 'vitest'
import {
	ApiFailure,
	createHttpClient,
	InvalidResponse,
} from '#/shared/adapters/http-client'
import { Forbidden, NotFound, Unavailable } from '#/shared/domain/errors'
import { organizationId, teamId } from '#/shared/domain/identifiers'
import { parseResources } from '#/shared/domain/resources'
import { serviceCount } from '../domain/quota'
import { createHttpQuotas } from './http-quotas'
import { describeQuotasPort } from './quotas-port.contract'
import {
	createFakeQuotasApi,
	exampleQuota,
	exampleRules,
} from './testing/fake-quotas-api'

const team = teamId('produit-web')
const organization = organizationId('exemple')
const limit = parseResources({ memory: '32Gi', cpu: '16', storage: '500Gi' })

function quotasOn(fetch: typeof globalThis.fetch) {
	const http = createHttpClient({
		baseUrl: 'http://api.test',
		authentication: {
			token: async () => 't',
			renew: () => Promise.reject(new Error('renew')),
		},
		fetch,
	})
	return createHttpQuotas({ http })
}

const answering = (body: unknown, status = 200) =>
	quotasOn(async () => Response.json(body, { status }))

const refusing = (status: number, code: string, details: object = {}) =>
	answering({ code, message: `Message of ${code}`, status, details }, status)

describeQuotasPort('http', () => ({
	port: quotasOn(createFakeQuotasApi()),
	team: teamId('donnees'),
	organization,
}))

describe('http quotas', () => {
	it('translates the example of the contract', async () => {
		const quota = await answering({ ...exampleQuota, colour: 'blue' }).get(team)

		expect(quota).toEqual({
			limit,
			used: parseResources({ memory: '10Gi', cpu: '5', storage: '110Gi' }),
			consumers: [
				{
					project: 'boutique',
					service: 'boutique-db',
					deleted: false,
					resources: parseResources({
						memory: '4Gi',
						cpu: '2',
						storage: '50Gi',
					}),
				},
				{
					project: 'boutique',
					service: 'catalogue-db',
					deleted: false,
					resources: parseResources({
						memory: '4Gi',
						cpu: '2',
						storage: '40Gi',
					}),
				},
				{
					project: 'boutique',
					service: 'stats-db',
					deleted: true,
					resources: parseResources({
						memory: '2Gi',
						cpu: '1',
						storage: '20Gi',
					}),
				},
			],
		})
	})

	it('gives each team of an organization the quota of the team', async () => {
		const port = quotasOn(createFakeQuotasApi())

		const found = await port.ofOrganization(organization)

		expect(found).toEqual({
			organization: 'exemple',
			limit: parseResources({ memory: '192Gi', cpu: '88', storage: '9000Gi' }),
			teams: [
				{ team: 'donnees', quota: await port.get(teamId('donnees')) },
				{ team: 'produit-web', quota: await port.get(team) },
			],
		})
	})

	it('counts the services of a team it cannot read', async () => {
		const fake = createFakeQuotasApi()
		const port = quotasOn(async (input, init) =>
			String(input).endsWith('/teams/donnees/quota')
				? Response.json(
						{ code: 'not_found', message: 'Nothing', details: {} },
						{ status: 404 },
					)
				: fake(input, init),
		)

		const { teams } = await port.ofOrganization(organization)

		expect(teams[0]).toEqual({
			team: 'donnees',
			quota: {
				limit: parseResources({ cpu: '48', memory: '96Gi', storage: '6000Gi' }),
				used: parseResources({ cpu: '20', memory: '48Gi', storage: '2100Gi' }),
				consumers: [],
				hiddenServices: 4,
			},
		})
		expect(teams.map(({ quota }) => serviceCount(quota))[0]).toBe(4)
		expect(teams[1]?.quota.hiddenServices).toBeUndefined()
	})

	it('reads every organization with two requests', async () => {
		const fetch = vi.fn(createFakeQuotasApi())

		const every = await quotasOn(fetch).everyOrganization()

		expect(
			every.map((quota) => [quota.organization, quota.teams.length]),
		).toEqual([
			['exemple', 2],
			['exemple-labo', 1],
		])
		expect(fetch).toHaveBeenCalledTimes(2)
	})

	it('invents no quota for a team missing from the list', async () => {
		const fake = createFakeQuotasApi()
		const port = quotasOn(async (input, init) =>
			String(input).endsWith('/api/v1/quotas')
				? Response.json({ items: [] })
				: fake(input, init),
		)

		await expect(port.everyOrganization()).rejects.toThrow(Unavailable)
	})

	it.each([
		['cpu', { cpu: '500m' }, 500],
		['memory', { memory: '16Gi' }, 16384],
		['storage', { storage: '1Ti' }, 1048576],
	])('reads a maximum of %s', async (resource, maximum, amount) => {
		const port = answering({
			items: [{ kind: 'database', mode: 'limited', maximum }],
		})

		expect(await port.rules(team)).toEqual([
			{ subject: 'db', mode: 'limited', maximum: { resource, amount } },
		])
	})

	it('leaves out a rule of an unknown kind, and adds none of its own', async () => {
		const port = answering({
			items: [
				...exampleRules,
				{ kind: 'cache', mode: 'free', maximum: { memory: '1Gi' } },
			],
		})

		expect((await port.rules(team)).map(({ subject }) => subject)).toEqual([
			'db',
			'storage',
		])
	})

	it('changes the mode of a rule, not its maximum', async () => {
		const fetch = vi.fn(createFakeQuotasApi())

		await quotasOn(fetch).setRule(team, 'db', 'free')

		const [input, init] = fetch.mock.calls[0] ?? []
		expect(String(input)).toBe(
			'http://api.test/api/v1/teams/produit-web/rules/database',
		)
		expect(init?.method).toBe('PUT')
		expect(JSON.parse(String(init?.body))).toEqual({ mode: 'free' })
	})

	it('writes the quantities of a limit', async () => {
		const fetch = vi.fn(createFakeQuotasApi())
		fetch.mockImplementation(async () => Response.json({}))

		await quotasOn(fetch).setOrganizationLimit(organization, {
			memory: 1536,
			cpu: 500,
			storage: 0,
		})

		expect(JSON.parse(String(fetch.mock.calls[0]?.[1]?.body))).toEqual({
			limit: { cpu: '500m', memory: '1536Mi', storage: '0' },
		})
	})

	it('says how much is used when a limit goes below it', async () => {
		const port = refusing(409, 'limit_below_usage', {
			used: { cpu: '10', memory: '20Gi', storage: '180Gi' },
		})

		for (const change of [
			port.setLimit(team, limit),
			port.setOrganizationLimit(organization, limit),
		])
			await expect(change).rejects.toMatchObject({
				kind: 'limit-refused',
				refusal: {
					problem: 'below-usage',
					used: parseResources({
						memory: '20Gi',
						cpu: '10',
						storage: '180Gi',
					}),
				},
			})
	})

	it('says what lacks when a limit goes beyond what is left', async () => {
		const port = refusing(409, 'capacity_exceeded', {
			capacity: {
				available: { cpu: '12', memory: '24Gi', storage: '2Ti' },
				requested: { cpu: '0', memory: '32Gi', storage: '0' },
				missing: { cpu: '0', memory: '8Gi', storage: '0' },
			},
		})

		await expect(port.setLimit(team, limit)).rejects.toMatchObject({
			kind: 'limit-refused',
			refusal: {
				problem: 'beyond-free',
				available: parseResources({
					memory: '24Gi',
					cpu: '12',
					storage: '2Ti',
				}),
				requested: parseResources({
					memory: '32Gi',
					cpu: '0',
					storage: '0',
				}),
				missing: parseResources({ memory: '8Gi', cpu: '0', storage: '0' }),
			},
		})
	})

	it.each(['limit_below_usage', 'capacity_exceeded', 'something_new'])(
		'keeps the message of %s without the amounts it expects',
		async (code) => {
			const failure = refusing(409, code).setLimit(team, limit)

			await expect(failure).rejects.toThrow(ApiFailure)
			await expect(failure).rejects.toMatchObject({
				code,
				message: `Message of ${code}`,
			})
		},
	)

	it.each([
		['a malformed quantity', { limit: { ...exampleQuota.limit, cpu: 'x' } }],
		['no usage', { used: undefined }],
		['a malformed consumer', { consumers: [{ name: 'boutique-db' }] }],
	])('refuses a quota with %s', async (_, changes) => {
		await expect(
			answering({ ...exampleQuota, ...changes }).get(team),
		).rejects.toThrow(InvalidResponse)
	})

	it.each([
		['the mode on-request', { mode: 'on-request' }],
		['two resources', { maximum: { memory: '1Gi', cpu: '1' } }],
		['no amount', { maximum: {} }],
	])('refuses a rule with %s', async (_, changes) => {
		const port = answering({ items: [{ ...exampleRules[0], ...changes }] })

		await expect(port.rules(team)).rejects.toThrow(InvalidResponse)
	})

	it.each([
		[403, 'forbidden', Forbidden],
		[404, 'not_found', NotFound],
	])('translates a %i', async (status, code, error) => {
		const port = refusing(status, code)

		await expect(port.get(team)).rejects.toThrow(error)
		await expect(port.everyOrganization()).rejects.toThrow(error)
		await expect(port.setLimit(team, limit)).rejects.toThrow(error)
		await expect(port.setRule(team, 'db', 'free')).rejects.toThrow(error)
	})

	it('stops reading when aborted', async () => {
		const port = quotasOn(createFakeQuotasApi())
		const signal = AbortSignal.abort()
		const aborted = { name: 'AbortError' }

		await expect(port.get(team, signal)).rejects.toMatchObject(aborted)
		await expect(
			port.ofOrganization(organization, signal),
		).rejects.toMatchObject(aborted)
		await expect(port.everyOrganization(signal)).rejects.toMatchObject(aborted)
		await expect(port.rules(team, signal)).rejects.toMatchObject(aborted)
	})
})
