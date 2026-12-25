import { describe, expect, it } from 'vitest'
import { parseResources } from '#/shared/domain/resources'
import { isSameSize, resizedTo } from './resize'

const current = parseResources({ memory: '8Gi', cpu: '4', storage: '40Gi' })

describe('resize', () => {
	it('takes the new size when the disk grows', () => {
		const large = parseResources({ memory: '16Gi', cpu: '4', storage: '200Gi' })

		expect(resizedTo(current, large)).toEqual(large)
	})

	it('keeps the disk when the new one is smaller', () => {
		const small = parseResources({ memory: '2Gi', cpu: '1', storage: '20Gi' })

		expect(resizedTo(current, small)).toEqual(
			parseResources({ memory: '2Gi', cpu: '1', storage: '40Gi' }),
		)
	})

	it('knows when nothing changes', () => {
		expect(isSameSize(current, { ...current })).toBe(true)
		expect(isSameSize(current, { ...current, cpu: 1000 })).toBe(false)
	})
})
