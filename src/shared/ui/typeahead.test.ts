import { describe, expect, it } from 'vitest'
import { findTyped, type Typed, type } from './typeahead'

const labels = ['Marc Lefort', 'Élodie Faure', 'Marie Petit', 'Tom Nguyen']

const typed = (keys: string, delay = 100): Typed =>
	[...keys].reduce<Typed>(
		(current, key, index) => type(current, key, (index + 1) * delay),
		{ text: '', at: 0 },
	)

describe('typeahead', () => {
	it.each([
		['t', 0, 3],
		['e', 0, 1],
		['mari', 0, 2],
		['marc l', 0, 0],
		['m', 0, 2],
		['mm', 0, 2],
		['m', 2, 0],
		['z', 2, 2],
	])('goes with "%s" from %i to %i', (keys, current, expected) => {
		expect(findTyped(labels, current, typed(keys))).toBe(expected)
	})

	it('starts afresh after a pause', () => {
		expect(typed('mt', 1_000).text).toBe('t')
	})
})
