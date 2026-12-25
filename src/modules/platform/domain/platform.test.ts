import { describe, expect, it } from 'vitest'
import { noResources, parseResources } from '#/shared/domain/resources'
import { capacityOf, trendOf } from './platform'

describe('platform', () => {
	it('counts only the machines that are online', () => {
		const capacity = parseResources({ memory: '96Gi', cpu: '32', storage: '0' })
		const machine = { name: 'a', capacity, used: noResources }

		expect(
			capacityOf([
				{ ...machine, online: true },
				{ ...machine, online: false },
			]),
		).toEqual(capacity)
	})

	it('compares the first and the last day', () => {
		const first = { at: new Date(2027, 0, 1), used: 100 }
		const last = { at: new Date(2027, 0, 15), used: 80 }

		expect(
			trendOf([first, { at: new Date(2027, 0, 8), used: 200 }, last]),
		).toEqual({ first, last, change: -20, days: 14 })
	})

	it('sees no trend in a single day', () => {
		expect(trendOf([])).toBeUndefined()
		expect(trendOf([{ at: new Date(), used: 100 }])).toBeUndefined()
	})
})
