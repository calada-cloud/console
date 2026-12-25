import { describe, expect, it } from 'vitest'
import type { Quota } from '#/modules/quotas/domain/quota'
import type {
	Condition,
	PlacedService,
} from '#/modules/services/domain/service'
import type { Team } from '#/modules/teams/domain/team'
import {
	organizationId,
	projectId,
	serviceName,
	teamId,
} from '#/shared/domain/identifiers'
import { noResources, parseResources } from '#/shared/domain/resources'
import type { Machine } from './platform'
import { healthOf, type PlatformState, watchList } from './watch-list'

const condition = (
	type: Condition['type'],
	status: Condition['status'],
): Condition => ({ type, status, reason: '', message: '' })

const database = (
	name: string,
	conditions: readonly Condition[],
	usedStorage = '1Gi',
): PlacedService => ({
	project: projectId('shop'),
	service: {
		kind: 'db',
		name: serviceName(name),
		resources: parseResources({ memory: '1Gi', cpu: '1', storage: '10Gi' }),
		usage: parseResources({ memory: '0', cpu: '0', storage: usedStorage }),
		conditions,
	},
})

const ready = condition('Ready', 'True')
const machine: Machine = {
	name: 'a',
	online: true,
	capacity: noResources,
	used: noResources,
}
const team: Team = {
	id: teamId('web'),
	name: 'Web',
	organization: { id: organizationId('north'), name: 'North' },
	projects: [{ id: projectId('shop'), name: 'Shop' }],
	members: [],
}
const quota: Quota = {
	limit: parseResources({ memory: '4Gi', cpu: '4', storage: '10Gi' }),
	used: parseResources({ memory: '3Gi', cpu: '1', storage: '1Gi' }),
	consumers: [],
}

const calm: PlatformState = {
	machines: [machine],
	services: [database('shop-db', [ready])],
	teams: [team],
	quotas: [],
	refusals: { access: 0, limits: 0 },
}

describe('watch list', () => {
	it('is empty when nothing stands out', () => {
		expect(watchList(calm)).toEqual([])
	})

	it('puts what is broken first', () => {
		const items = watchList({
			machines: [machine, { ...machine, name: 'b', online: false }],
			services: [
				database('full-db', [ready], '9Gi'),
				database('bare-db', [ready, condition('BackedUp', 'False')]),
				database('lost-db', []),
				database('down-db', [condition('Ready', 'False')]),
			],
			teams: [team],
			quotas: [{ team: team.id, quota }],
			refusals: { access: 1, limits: 0 },
		})

		expect(
			items.map((item) =>
				'service' in item ? `${item.reason} ${item.service.name}` : item.reason,
			),
		).toEqual([
			'machine-offline',
			'service-failed down-db',
			'service-unknown lost-db',
			'not-backed-up bare-db',
			'quota',
			'disk full-db',
			'refusals',
		])
	})
})

describe('health', () => {
	it('says that everything works only when all is known', () => {
		expect(healthOf(calm)).toEqual({ state: 'working' })
		expect(healthOf({ ...calm, services: [database('lost-db', [])] })).toEqual({
			state: 'services-unknown',
			count: 1,
		})
	})

	it('names the worst cause', () => {
		expect(
			healthOf({
				machines: [{ ...machine, online: false }],
				services: [database('down-db', [condition('Ready', 'False')])],
			}),
		).toEqual({ state: 'machines-offline', count: 1 })
	})
})
