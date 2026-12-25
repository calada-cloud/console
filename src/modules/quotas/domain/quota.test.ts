import { describe, expect, it } from 'vitest'
import {
	organizationId,
	projectId,
	serviceName,
	teamId,
} from '#/shared/domain/identifiers'
import {
	addResources,
	parseBytes,
	parseResources,
} from '#/shared/domain/resources'
import {
	addedShare,
	blockingResource,
	deletedCount,
	distributionOf,
	isNearLimit,
	largestConsumers,
	limitProblem,
	missing,
	type OrganizationQuota,
	type Quota,
	remaining,
	serviceCount,
	sharedOut,
	startingLimit,
	steppedLimit,
	toDistribute,
	totalQuota,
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
	deleted: false,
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

describe('counting the services', () => {
	it('sets apart the deleted ones, which still count in the quota', () => {
		const old = {
			...consumer('stats-db', { memory: '2Gi', cpu: '1', storage: '0' }),
			deleted: true,
		}
		const withDeleted = { ...quota, consumers: [...quota.consumers, old] }

		expect(serviceCount(withDeleted)).toBe(5)
		expect(deletedCount(withDeleted)).toBe(1)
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

describe('distributing the platform', () => {
	const quotaOf = (limit: string, used: string): Quota => ({
		limit: parseResources({ memory: limit, cpu: '8', storage: '100Gi' }),
		used: parseResources({ memory: used, cpu: '2', storage: '0' }),
		consumers: [],
	})
	const capacity = parseResources({
		memory: '64Gi',
		cpu: '20',
		storage: '150Gi',
	})
	const teams = [quotaOf('32Gi', '24Gi'), quotaOf('16Gi', '4Gi')]
	const organization: OrganizationQuota = {
		organization: organizationId('north'),
		limit: parseResources({ memory: '56Gi', cpu: '18', storage: '200Gi' }),
		teams: teams.map((quota, index) => ({
			team: teamId(`team-${index}`),
			quota,
		})),
	}

	const limits = teams.map(({ limit }) => limit)

	it('adds up the teams', () => {
		expect(totalQuota(teams)).toEqual({
			limit: parseResources({ memory: '48Gi', cpu: '16', storage: '200Gi' }),
			used: parseResources({ memory: '28Gi', cpu: '4', storage: '0' }),
		})
	})

	it('says what the teams of an organization received', () => {
		expect(sharedOut(organization)).toEqual({
			limit: organization.limit,
			used: totalQuota(teams).limit,
		})
	})

	it('says what is left to give, never less than nothing', () => {
		expect(toDistribute(capacity, limits)).toEqual(
			parseResources({ memory: '16Gi', cpu: '4', storage: '0' }),
		)
	})

	it('splits the capacity in three', () => {
		expect(distributionOf(capacity, [organization])).toEqual({
			used: parseResources({ memory: '28Gi', cpu: '4', storage: '0' }),
			granted: parseResources({ memory: '28Gi', cpu: '14', storage: '200Gi' }),
			free: parseResources({ memory: '8Gi', cpu: '2', storage: '0' }),
		})
	})

	it('warns from three quarters of a limit', () => {
		expect(isNearLimit(quotaOf('32Gi', '24Gi'), 'memory')).toBe(true)
		expect(isNearLimit(quotaOf('32Gi', '23Gi'), 'memory')).toBe(false)
		expect(isNearLimit(quotaOf('0', '0'), 'memory')).toBe(false)
	})

	it('keeps a limit between the usage and what is left', () => {
		const team = quotaOf('32Gi', '24Gi')
		const free = toDistribute(capacity, limits)
		const problemOf = (memory: string) =>
			limitProblem(team, free, parseBytes(memory), 'memory')

		expect(problemOf('24Gi')).toBeUndefined()
		expect(problemOf('23Gi')).toBe('below-usage')
		expect(problemOf('48Gi')).toBeUndefined()
		expect(problemOf('49Gi')).toBe('beyond-free')
	})

	it('steps up and down without leaving these bounds', () => {
		const team = quotaOf('32Gi', '22Gi')
		const free = toDistribute(capacity, [
			team.limit,
			quotaOf('30Gi', '4Gi').limit,
		])
		const step = (from: string, direction: 1 | -1) =>
			steppedLimit(team, free, parseBytes(from), 'memory', direction)

		expect(step('28Gi', 1)).toBe(parseBytes('32Gi'))
		expect(step('32Gi', 1)).toBe(parseBytes('34Gi'))
		expect(step('32Gi', -1)).toBe(parseBytes('28Gi'))
		expect(step('24Gi', -1)).toBe(parseBytes('22Gi'))
		expect(step('22Gi', -1)).toBe(parseBytes('22Gi'))
	})

	it('accepts a limit that did not move, even over the usage', () => {
		const team = quotaOf('16Gi', '24Gi')

		expect(
			limitProblem(team, capacity, parseBytes('16Gi'), 'memory'),
		).toBeUndefined()
	})

	it('starts a team within what is left', () => {
		expect(startingLimit(capacity)).toEqual(
			parseResources({ memory: '16Gi', cpu: '8', storage: '150Gi' }),
		)
	})
})
