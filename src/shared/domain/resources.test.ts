import { describe, expect, it } from 'vitest'
import {
	addResources,
	formatAmount,
	formatChange,
	formatQuantity,
	isPlural,
	parseAmount,
	parseBytes,
	parseCpu,
	parseResources,
	roundUp,
} from './resources'

describe('quantities', () => {
	it.each([
		['512Mi', 512],
		['4Gi', 4096],
		['1Ti', 1048576],
		['0', 0],
	])('reads %s', (quantity, mebibytes) => {
		expect(parseBytes(quantity)).toBe(mebibytes)
	})

	it.each([
		['500m', 500],
		['2', 2000],
		['0.25', 250],
	])('reads %s of cpu', (quantity, millicores) => {
		expect(parseCpu(quantity)).toBe(millicores)
	})

	it.each(['4GB', '-1Gi', '1.5Gi', '12', ''])('rejects %j', (quantity) => {
		expect(() => parseBytes(quantity)).toThrow(TypeError)
	})

	it.each(['2 cores', '1.2345', '-1', ''])('rejects %j of cpu', (quantity) => {
		expect(() => parseCpu(quantity)).toThrow(TypeError)
	})

	it('adds resources without rounding', () => {
		const half = parseResources({
			memory: '512Mi',
			cpu: '100m',
			storage: '1Gi',
		})

		expect(addResources(half, half)).toEqual(
			parseResources({ memory: '1Gi', cpu: '200m', storage: '2Gi' }),
		)
	})

	it.each([
		['memory', parseBytes('8Gi'), '8 Go'],
		['memory', parseBytes('5222Mi'), '5,1 Go'],
		['memory', parseBytes('512Mi'), '0,5 Go'],
		['cpu', parseCpu('900m'), '0,9 cœur'],
		['cpu', parseCpu('1'), '1 cœur'],
		['cpu', parseCpu('1.99'), '2 cœurs'],
		['cpu', parseCpu('6'), '6 cœurs'],
		['storage', parseBytes('20000Gi'), '20 000 Go'],
	] as const)('writes %s %d as %s', (kind, amount, text) => {
		expect(formatQuantity(kind, amount).replace(/\s/g, ' ')).toBe(text)
	})

	it('writes an amount without its unit', () => {
		expect(formatAmount('memory', parseBytes('32Gi'))).toBe('32')
	})

	it.each([
		['memory', '32', parseBytes('32Gi')],
		['cpu', '8', parseCpu('8')],
		['storage', '6 000', parseBytes('6000Gi')],
		[
			'storage',
			formatAmount('storage', parseBytes('6000Gi')),
			parseBytes('6000Gi'),
		],
		['memory', '1,5', undefined],
		['memory', '-4', undefined],
		['memory', '', undefined],
	] as const)('reads %s typed as "%s"', (kind, text, amount) => {
		expect(parseAmount(kind, text)).toBe(amount)
	})

	it('rounds up to a whole unit', () => {
		expect(roundUp('memory', parseBytes('5222Mi'))).toBe(parseBytes('6Gi'))
		expect(roundUp('cpu', parseCpu('2'))).toBe(parseCpu('2'))
	})

	it.each([
		['40Gi', 1, '+40 Go'],
		['4Gi', -1, '−4 Go'],
		['0', 1, '0 Go'],
	])('writes a change of %s times %d with its sign', (amount, way, text) => {
		expect(
			formatChange('memory', parseBytes(amount) * way).replace(/\s/g, ' '),
		).toBe(text)
	})

	it('follows the French plural, from two', () => {
		expect(isPlural('memory', parseBytes('1536Mi'))).toBe(false)
		expect(isPlural('memory', parseBytes('2Gi'))).toBe(true)
	})
})
