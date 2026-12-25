import { describe, expect, it } from 'vitest'
import { containsText, ofName } from './text'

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

describe('ofName', () => {
	it.each([
		['Paul Girard', 'de Paul Girard'],
		['Olivier Roux', "d'Olivier Roux"],
		['Élodie Faure', "d'Élodie Faure"],
		['Yanis Morel', 'de Yanis Morel'],
	])('introduces "%s" as "%s"', (name, expected) => {
		expect(ofName(name)).toBe(expected)
	})
})
