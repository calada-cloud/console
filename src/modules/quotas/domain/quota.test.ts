import { describe, expect, it } from 'vitest'
import { projectId, serviceName } from '#/shared/domain/identifiers'
import {
	addResources,
	parseBytes,
	parseResources,
} from '#/shared/domain/resources'
import {
	addedShare,
	blockingResource,
	largestConsumers,
	missing,
	type Quota,
	remaining,
	usedShare,
	withoutService,
} from './quota'

const boutique = projectId('boutique')

const consumer = (
	name: string,
	quantities: Parameters<typeof parseResources>[0],
) => ({
	project: boutique,
	service: serviceName(name),
	resources: parseResources(quantities),
})

const quota: Quota = {
	limit: parseResources({ memory: '32Gi', cpu: '16', storage: '0' }),
	used: parseResources({ memory: '20Gi', cpu: '18', storage: '0' }),
	consumers: [
		consumer('catalogue-db', { memory: '4Gi', cpu: '2', storage: '0' }),
		consumer('boutique-db', { memory: '8Gi', cpu: '10', storage: '0' }),
		consumer('photos', { memory: '0', cpu: '0', storage: '0' }),
		consumer('boutique-web', { memory: '2Gi', cpu: '1', storage: '0' }),
		consumer('boutique-api', { memory: '4Gi', cpu: '2', storage: '0' }),
	],
}

describe('quota', () => {
	it('says what is left', () => {
		expect(remaining(quota, 'memory')).toBe(parseBytes('12Gi'))
		expect(usedShare(quota, 'memory')).toBe(0.625)
	})

	it('has nothing left when the limit went below the usage', () => {
		expect(remaining(quota, 'cpu')).toBe(0)
		expect(usedShare(quota, 'cpu')).toBe(1)
	})

	it('is full when nothing was granted', () => {
		expect(remaining(quota, 'storage')).toBe(0)
		expect(usedShare(quota, 'storage')).toBe(1)
	})
})

describe('adding a service', () => {
	it('fits up to the limit', () => {
		const added = parseResources({ memory: '12Gi', cpu: '0', storage: '0' })

		expect(missing(quota, added, 'memory')).toBe(0)
		expect(blockingResource(quota, added)).toBeUndefined()
	})

	it('says what blocks and how much is missing', () => {
		const added = parseResources({ memory: '16Gi', cpu: '0', storage: '10Gi' })

		expect(blockingResource(quota, added)).toBe('memory')
		expect(missing(quota, added, 'memory')).toBe(parseBytes('4Gi'))
		expect(missing(quota, added, 'storage')).toBe(parseBytes('10Gi'))
	})

	it('says which part of the limit it takes, up to the limit', () => {
		const small = parseResources({ memory: '4Gi', cpu: '1', storage: '1Gi' })
		const large = parseResources({ memory: '64Gi', cpu: '1', storage: '1Gi' })

		expect(addedShare(quota, small, 'memory')).toBe(0.125)
		expect(addedShare(quota, large, 'memory')).toBe(0.375)
		expect(addedShare(quota, small, 'cpu')).toBe(0)
		expect(addedShare(quota, small, 'storage')).toBe(0)
	})

	it('is not blocked by a full resource it does not use', () => {
		const added = parseResources({ memory: '1Gi', cpu: '0', storage: '0' })

		expect(blockingResource(quota, added)).toBeUndefined()
	})
})

describe('resizing a service', () => {
	it('may keep or lower what it takes in a full quota', () => {
		const current = parseResources({ memory: '8Gi', cpu: '4', storage: '0' })
		const smaller = parseResources({ memory: '4Gi', cpu: '2', storage: '0' })
		const larger = parseResources({ memory: '8Gi', cpu: '5', storage: '0' })

		expect(blockingResource(quota, current, current)).toBeUndefined()
		expect(blockingResource(quota, smaller, current)).toBeUndefined()
		expect(blockingResource(quota, larger, current)).toBe('cpu')
	})
})

describe('largestConsumers', () => {
	it('lists the services that take the most, then by name', () => {
		expect(
			largestConsumers(quota, 'memory', 3).map(({ service }) => service),
		).toEqual(['boutique-db', 'boutique-api', 'catalogue-db'])
	})

	it('leaves out the services that take nothing', () => {
		expect(largestConsumers(quota, 'storage', 3)).toEqual([])
	})
})

describe('withoutService', () => {
	it('gives back what a counted service takes', () => {
		const name = serviceName('boutique-db')
		const before = withoutService(quota, boutique, name)

		expect(before.used).toEqual(
			parseResources({ memory: '12Gi', cpu: '8', storage: '0' }),
		)
		expect(before.consumers).toHaveLength(4)
		expect(
			addResources(
				before.used,
				parseResources({ memory: '8Gi', cpu: '10', storage: '0' }),
			),
		).toEqual(quota.used)
	})

	it('changes nothing for a service that is not counted yet', () => {
		expect(withoutService(quota, boutique, serviceName('commandes-db'))).toBe(
			quota,
		)
		expect(
			withoutService(quota, projectId('ventes'), serviceName('boutique-db')),
		).toBe(quota)
	})
})
