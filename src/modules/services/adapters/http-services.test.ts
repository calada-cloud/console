import { describe, expect, it, vi } from 'vitest'
import { ApiFailure, createHttpClient } from '#/shared/adapters/http-client'
import { NotFound, Unavailable } from '#/shared/domain/errors'
import { projectId, serviceName } from '#/shared/domain/identifiers'
import { parseResources } from '#/shared/domain/resources'
import type { CreateService } from '../domain/create-service'
import { availabilityOf, backupOf, refusalOf } from '../domain/service'
import { createHttpServices } from './http-services'
import { describeServicesPort } from './services-port.contract'
import {
	createFakeServicesApi,
	exampleDatabase,
} from './testing/fake-services-api'

const boutique = projectId('boutique')
const database = serviceName('boutique-db')

const request: CreateService = {
	kind: 'db',
	name: serviceName('commandes-db'),
	resources: parseResources({ memory: '4Gi', cpu: '500m', storage: '50Gi' }),
	settings: { '/version': '17', '/backupSettings/enabled': false },
}

function servicesOn(fetch: typeof globalThis.fetch) {
	const http = createHttpClient({
		baseUrl: 'http://api.test',
		authentication: {
			token: async () => 't',
			renew: () => Promise.reject(new Error('renew')),
		},
		fetch,
	})
	return createHttpServices({ http })
}

const servicesWith = (changes: object) =>
	servicesOn(createFakeServicesApi([{ ...exampleDatabase, ...changes }]))

async function listedDatabase(changes: object) {
	const [service] = await servicesWith(changes).list(boutique)
	if (service?.kind !== 'db') throw new Error('No database')
	return service
}

describeServicesPort(
	'http',
	() => ({
		port: servicesOn(createFakeServicesApi()),
		project: boutique,
		emptyProject: projectId('prototype'),
		database,
	}),
	['db'],
)

describe('http services', () => {
	it('leaves out a service of an unknown kind', async () => {
		const port = servicesOn(
			createFakeServicesApi([
				exampleDatabase,
				{ ...exampleDatabase, kind: 'cache', name: 'sessions' },
			]),
		)

		expect((await port.list(boutique)).map(({ name }) => name)).toEqual([
			database,
		])
		expect(await port.everywhere()).toHaveLength(1)
		await expect(port.get(boutique, serviceName('sessions'))).rejects.toThrow(
			NotFound,
		)
	})

	it.each(['missing', 'unconfirmed', 'something-new'])(
		'does not say backed up when the backup is %s',
		async (state) => {
			const service = await listedDatabase({
				backup: { state, lastBackupAt: '2026-12-25T03:00:00Z' },
			})

			expect(backupOf(service)).toEqual({ state: 'missing' })
			expect(service).not.toHaveProperty('lastBackupAt')
		},
	)

	it('says when the confirmed backup was made', async () => {
		expect(backupOf(await listedDatabase({}))).toEqual({
			state: 'done',
			at: new Date('2026-12-25T03:00:00Z'),
		})
	})

	it.each([
		['online', { state: 'online' }],
		['starting', { state: 'starting' }],
		['unknown', { state: 'unknown' }],
		['failed', { state: 'failed', message: 'En panne' }],
	])('reads the availability %s', async (availability, expected) => {
		expect(
			availabilityOf(await listedDatabase({ availability })),
		).toStrictEqual(expected)
	})

	it('says why the last request was refused', async () => {
		const service = await listedDatabase({
			lastRequest: { state: 'refused', reason: 'version_not_available' },
		})

		expect(refusalOf(service)).toBe("Cette version n'est pas disponible.")
	})

	it.each(['pending', 'applied', 'unknown'])(
		'has no refusal when the last request is %s',
		async (state) => {
			const service = await listedDatabase({
				lastRequest: { state, reason: null },
			})

			expect(refusalOf(service)).toBeUndefined()
		},
	)

	it('translates the details', async () => {
		const details = await servicesWith({
			createdBy: null,
			usage: null,
			access: {
				state: 'confirmed',
				items: [
					{ kind: 'Group', id: 'ops', name: 'ops', role: 'read' },
					{ kind: 'Application', id: 'api', name: 'api', role: 'write' },
				],
			},
		}).get(boutique, database)

		expect(details.createdBy).toBe('une personne inconnue')
		expect(details).not.toHaveProperty('measured')
		expect(details.service.usage).toEqual({ storage: 0 })
		expect(details.access).toEqual([
			{
				beneficiary: { kind: 'application', id: 'api', name: 'api' },
				role: 'write',
			},
		])
		expect(details.backups).toEqual([
			new Date('2026-12-24T03:00:00Z'),
			new Date('2026-12-25T03:00:00Z'),
		])
	})

	it('gives what a person needs to connect', async () => {
		const details = await servicesWith({}).get(boutique, database)

		expect(details).toMatchObject({
			accessState: 'confirmed',
			connection: {
				host: 'boutique-db.boutique.db.example.org',
				port: 5432,
				database: 'app',
				issuer: 'https://id.example.org/realms/calada',
				clientId: 'psql',
			},
		})
	})

	it('has no connection when the API gives none', async () => {
		expect(
			await servicesWith({ connection: null }).get(boutique, database),
		).not.toHaveProperty('connection')
	})

	it.each([
		['confirmed', 'applied', 'confirmed'],
		['confirmed', 'refused', 'confirmed'],
		['confirmed', 'pending', 'unconfirmed'],
		['inactive', 'applied', 'inactive'],
		['unconfirmed', 'applied', 'unconfirmed'],
		['something-new', 'applied', 'unconfirmed'],
	])(
		'reads the access state %s, with the last request %s, as %s',
		async (state, request, expected) => {
			const { accessState } = await servicesWith({
				access: { ...exampleDatabase.access, state },
				lastRequest: { state: request, reason: null },
			}).get(boutique, database)

			expect(accessState).toBe(expected)
		},
	)

	it('gives what was measured', async () => {
		const { measured } = await servicesWith({}).get(boutique, database)

		expect(measured).toEqual({ cpu: 120, memory: 1843, storage: 12288 })
	})

	it('builds the creation body from the field paths', async () => {
		const fetch = vi.fn(createFakeServicesApi())

		await servicesOn(fetch).create(boutique, request)

		expect(JSON.parse(String(fetch.mock.calls[0]?.[1]?.body))).toEqual({
			kind: 'database',
			name: 'commandes-db',
			version: '17',
			resources: { memory: '4Gi', cpu: '500m', storage: '50Gi' },
			backupSettings: { enabled: false },
		})
	})

	it('says when a deleted service keeps the name', async () => {
		const port = servicesWith({})
		await port.delete(boutique, database)

		await expect(
			port.create(boutique, { ...request, name: database }),
		).rejects.toMatchObject({ kind: 'name-taken', by: 'deleted-service' })
	})

	it('keeps an unknown error code', async () => {
		const port = servicesOn(async () =>
			Response.json(
				{ code: 'maximum_exceeded', message: 'Too large', details: {} },
				{ status: 409 },
			),
		)

		const failure = port.create(boutique, request)

		await expect(failure).rejects.toThrow(ApiFailure)
		await expect(failure).rejects.toMatchObject({ code: 'maximum_exceeded' })
	})

	it.each(['storage', 'app'] as const)(
		'cannot create a service of kind %s and sends nothing',
		async (kind) => {
			const fetch = vi.fn(createFakeServicesApi())

			await expect(
				servicesOn(fetch).create(boutique, { ...request, kind }),
			).rejects.toThrow(Unavailable)
			expect(fetch).not.toHaveBeenCalled()
		},
	)
})
