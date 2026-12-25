import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryPorts } from '#/app/container'
import { createInstantSandbox } from '#/app/testing/instant-sandbox'
import { projectId, serviceName, teamId } from '#/shared/domain/identifiers'
import { parseResources } from '#/shared/domain/resources'
import type { CreateService } from '../domain/create-service'
import { availabilityOf, backupOf } from '../domain/service'
import { describeServicesPort } from './services-port.contract'

const boutique = projectId('boutique')

const request: CreateService = {
	kind: 'db',
	name: serviceName('commandes-db'),
	resources: parseResources({ memory: '4Gi', cpu: '2', storage: '50Gi' }),
	settings: { backup: true },
}

describeServicesPort('memory', () => ({
	port: createMemoryPorts(createInstantSandbox()).services,
	project: boutique,
	emptyProject: projectId('prototype'),
	database: serviceName('boutique-db'),
}))

describe('creation in memory', () => {
	afterEach(() => {
		vi.useRealTimers()
	})

	it('counts the service in the quota and in the recent changes', async () => {
		const { services, quotas, audit } = createMemoryPorts(
			createInstantSandbox(),
		)

		await services.create(boutique, request)

		expect((await quotas.get(teamId('produit-web'))).used).toEqual(
			parseResources({ memory: '24Gi', cpu: '12', storage: '230Gi' }),
		)
		expect((await audit.recent(boutique))[0]).toMatchObject({
			actor: { name: 'Samira Benali' },
			action: 'db.create',
			service: 'commandes-db',
		})
	})

	it('goes online after a while', async () => {
		vi.useFakeTimers({ toFake: ['Date'] })
		const { services } = createMemoryPorts(createInstantSandbox())
		await services.create(boutique, request)
		const stateOf = async () => {
			const list = await services.list(boutique)
			const created = list.find(({ name }) => name === request.name)
			return created && availabilityOf(created).state
		}

		expect(await stateOf()).toBe('starting')
		vi.setSystemTime(Date.now() + 60_000)
		expect(await stateOf()).toBe('online')
	})

	it('says when a database has no backup', async () => {
		const { services } = createMemoryPorts(createInstantSandbox())

		const created = await services.create(boutique, {
			...request,
			settings: { backup: false },
		})

		expect(created.kind === 'db' && backupOf(created)).toEqual({
			state: 'missing',
		})
	})
	it('gives back the quota and records each change', async () => {
		const { services, quotas, audit } = createMemoryPorts(
			createInstantSandbox(),
		)
		const database = serviceName('boutique-db')

		await services.resize(
			boutique,
			database,
			parseResources({ memory: '4Gi', cpu: '2', storage: '50Gi' }),
		)
		expect((await quotas.get(teamId('produit-web'))).used).toEqual(
			parseResources({ memory: '16Gi', cpu: '8', storage: '190Gi' }),
		)
		await services.delete(boutique, database)
		expect((await quotas.get(teamId('produit-web'))).used).toEqual(
			parseResources({ memory: '12Gi', cpu: '6', storage: '140Gi' }),
		)
		expect(
			(await audit.recent(boutique)).slice(0, 2).map(({ action }) => action),
		).toEqual(['db.delete', 'db.resize'])
	})
})
