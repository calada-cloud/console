import { describe, expect, it } from 'vitest'
import { parseBytes, parseResources } from '#/shared/domain/resources'
import { decide, limitedCount, type Rule } from './rules'

const maximum = { resource: 'memory', amount: parseBytes('16Gi') } as const

const rules: readonly Rule[] = [
	{ subject: 'db', mode: 'limited', maximum },
	{ subject: 'app', mode: 'free', maximum },
	{ subject: 'gpu', mode: 'on-request' },
]

const withMemory = (memory: string) =>
	parseResources({ memory, cpu: '4', storage: '900Gi' })

describe('team rules', () => {
	it('lets a free team create any size', () => {
		expect(decide(rules, 'app', withMemory('64Gi'))).toEqual({
			outcome: 'allowed',
		})
	})

	it('limits the size of one service, up to the maximum included', () => {
		expect(decide(rules, 'db', withMemory('16Gi'))).toEqual({
			outcome: 'allowed',
		})
		expect(decide(rules, 'db', withMemory('17Gi'))).toEqual({
			outcome: 'over-maximum',
			maximum,
		})
	})

	it('lets a service that is over the maximum shrink, not grow', () => {
		const current = withMemory('32Gi')

		expect(decide(rules, 'db', withMemory('24Gi'), current).outcome).toBe(
			'allowed',
		)
		expect(decide(rules, 'db', withMemory('48Gi'), current).outcome).toBe(
			'over-maximum',
		)
	})

	it('asks the infra team when a rule says so, or when there is none', () => {
		expect(decide(rules, 'gpu', withMemory('1Gi')).outcome).toBe('on-request')
		expect(decide(rules, 'storage', withMemory('0')).outcome).toBe('on-request')
	})

	it('counts the limits', () => {
		expect(limitedCount(rules)).toBe(1)
	})
})
