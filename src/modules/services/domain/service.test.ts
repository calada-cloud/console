import { describe, expect, it } from 'vitest'
import { serviceName } from '#/shared/domain/identifiers'
import { parseResources } from '#/shared/domain/resources'
import {
	availabilityOf,
	backupOf,
	type Condition,
	countByKind,
	type Database,
	diskAlertOf,
	needsAttention,
	refusalOf,
} from './service'

const lastBackupAt = new Date('2026-12-24T03:00:00Z')

const condition = (
	type: Condition['type'],
	status: Condition['status'],
	reason = 'Reason',
	message = '',
): Condition => ({ type, status, reason, message })

const healthy = [
	condition('Ready', 'True'),
	condition('Accepted', 'True'),
	condition('BackedUp', 'True'),
]

const database = (overrides: Partial<Database> = {}): Database => ({
	kind: 'db',
	name: serviceName('boutique-db'),
	resources: parseResources({ memory: '8Gi', cpu: '4', storage: '40Gi' }),
	usage: { storage: 18 * 1024 },
	conditions: healthy,
	lastBackupAt,
	...overrides,
})

const withCondition = (changed: Condition) =>
	database({
		conditions: [
			...healthy.filter(({ type }) => type !== changed.type),
			changed,
		],
	})

describe('service state', () => {
	it.each([
		[condition('Ready', 'True'), { state: 'online' }],
		[condition('Ready', 'False', 'Starting'), { state: 'starting' }],
		[condition('Ready', 'Unknown'), { state: 'unknown' }],
		[
			condition('Ready', 'False', 'CrashLoop', 'Mémoire insuffisante.'),
			{ state: 'failed', message: 'Mémoire insuffisante.' },
		],
	])('translates %o', (ready, availability) => {
		expect(availabilityOf(withCondition(ready))).toEqual(availability)
	})

	it('promises nothing without a Ready condition', () => {
		expect(availabilityOf(database({ conditions: [] }))).toEqual({
			state: 'unknown',
		})
	})

	it('stays online when the last request is refused', () => {
		const refused = withCondition(
			condition('Accepted', 'False', 'LimitExceeded', '16 Go au maximum.'),
		)

		expect(availabilityOf(refused).state).toBe('online')
		expect(refusalOf(refused)).toBe('16 Go au maximum.')
		expect(refusalOf(database())).toBeUndefined()
	})

	it('confirms a backup only when the platform does', () => {
		const { lastBackupAt: _, ...undated } = database()

		expect(backupOf(database())).toEqual({ state: 'done', at: lastBackupAt })
		expect(backupOf(withCondition(condition('BackedUp', 'False')))).toEqual({
			state: 'missing',
		})
		expect(backupOf(withCondition(condition('BackedUp', 'Unknown')))).toEqual({
			state: 'unconfirmed',
		})
		expect(backupOf(undated)).toEqual({ state: 'unconfirmed' })
	})

	it('alerts from 80 % of the disk', () => {
		const used = (gibibytes: number) =>
			database({ usage: { storage: gibibytes * 1024 } })

		expect(diskAlertOf(used(31))).toBeUndefined()
		expect(diskAlertOf(used(32))).toBe(0.8)
	})

	it('has no disk alert without a disk', () => {
		expect(
			diskAlertOf(
				database({
					resources: parseResources({ memory: '2Gi', cpu: '1', storage: '0' }),
					usage: { storage: 0 },
				}),
			),
		).toBeUndefined()
	})

	it.each([
		['healthy', database(), false],
		['starting', withCondition(condition('Ready', 'False', 'Starting')), false],
		['failed', withCondition(condition('Ready', 'False')), true],
		['unknown', withCondition(condition('Ready', 'Unknown')), true],
		['refused', withCondition(condition('Accepted', 'False')), true],
		['not backed up', withCondition(condition('BackedUp', 'False')), true],
		['almost full', database({ usage: { storage: 39 * 1024 } }), true],
	])('watches a %s service: %s', (_, service, watched) => {
		expect(needsAttention(service)).toBe(watched)
	})
})

describe('countByKind', () => {
	it('counts every kind, even the absent ones', () => {
		expect(countByKind([database(), database()])).toEqual({
			db: 2,
			storage: 0,
			app: 0,
		})
	})
})
