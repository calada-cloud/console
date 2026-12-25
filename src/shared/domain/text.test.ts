import { describe, expect, it } from 'vitest'
import { containsText } from './text'

describe('containsText', () => {
	it.each([
		['Équipe Données', 'donnees'],
		['Boutique', 'BOUT'],
		['Boutique', '  tique '],
		['Boutique', ''],
	])('finds in "%s" the query "%s"', (text, query) => {
		expect(containsText(text, query)).toBe(true)
	})

	it('rejects a query that is absent', () => {
		expect(containsText('Boutique', 'ventes')).toBe(false)
	})
})
