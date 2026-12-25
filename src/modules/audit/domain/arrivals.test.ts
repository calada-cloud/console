import { describe, expect, it } from 'vitest'
import { withArrivals } from './arrivals'
import type { AuditEntry } from './audit-entry'

const entry = (id: string): AuditEntry => ({
	id,
	at: new Date(2027, 0, 12),
	actor: { name: 'Ada', kind: 'person' },
	team: 'Atelier',
	origin: { address: '10.8.0.4', via: 'console' },
	action: 'quota.update',
	outcome: 'allowed',
})

describe('entries that arrive live', () => {
	it.each([
		[
			['5', '4'],
			['3', '2'],
			['5', '4', '3', '2'],
		],
		[
			['5', '4'],
			['4', '3'],
			['5', '4', '3'],
		],
		[[], ['3'], ['3']],
	])('puts %j before %j, once each', (arrivals, read, all) => {
		expect(
			withArrivals(arrivals.map(entry), read.map(entry)).map(({ id }) => id),
		).toEqual(all)
	})
})
