import { describe, expect, it } from 'vitest'
import { parseBytes, parseResources } from '#/shared/domain/resources'
import { remaining, usedShare } from './quota'

const quota = {
	limit: parseResources({ memory: '32Gi', cpu: '16', storage: '0' }),
	used: parseResources({ memory: '20Gi', cpu: '18', storage: '0' }),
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
