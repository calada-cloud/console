import { describe, expect, it } from 'vitest'
import { hasFilter, parseQuery, toggleFilter, writeQuery } from './audit-query'

describe('reading a query', () => {
	it.each([
		['equipe:interne', [{ field: 'team', value: 'interne' }]],
		[
			'equipe:"Produit web" action:db.connect',
			[
				{ field: 'team', value: 'Produit web' },
				{ field: 'action', value: 'db.connect' },
			],
		],
		['Équipe:Données', [{ field: 'team', value: 'Données' }]],
		['GRAVITÉ:erreur', [{ field: 'severity', value: 'erreur' }]],
		['equipe:"Produit we', [{ field: 'team', value: 'Produit we' }]],
	])('finds the filters of %s', (text, filters) => {
		expect(parseQuery(text)).toEqual({ filters, words: [] })
	})

	it.each([
		['', []],
		['   ', []],
		['léa  boutique', ['léa', 'boutique']],
		['"Léa Martin"', ['Léa', 'Martin']],
		['serveur:lame-1', ['serveur:lame-1']],
		['10.8.0.4', ['10.8.0.4']],
	])('takes the rest of « %s » as free words', (text, words) => {
		expect(parseQuery(text)).toEqual({ filters: [], words })
	})

	it.each(['equipe:', 'equipe:"', 'equipe:""', '"'])(
		'ignores %s while it is being typed',
		(text) => {
			expect(parseQuery(text)).toEqual({ filters: [], words: [] })
		},
	)
})

describe('writing a query', () => {
	it.each([
		'equipe:"Produit web" acteur:"Léa Martin" gravite:erreur',
		'type:données ressource:boutique-db connexion',
		'',
	])('gives back %s', (text) => {
		expect(writeQuery(parseQuery(text))).toBe(text)
	})

	it('never writes a value that would cut the query', () => {
		const written = writeQuery({
			filters: [{ field: 'team', value: 'Les "Pros" du web' }],
			words: [],
		})

		expect(written).toBe('equipe:"Les Pros du web"')
	})
})

describe('toggling a filter', () => {
	const team = { field: 'team', value: 'Produit web' } as const

	it('adds it, then takes it away', () => {
		const added = toggleFilter('gravite:erreur', team)

		expect(added).toBe('gravite:erreur equipe:"Produit web"')
		expect(toggleFilter(added, team)).toBe('gravite:erreur')
	})

	it('keeps the free words and the other values of the field', () => {
		expect(toggleFilter('equipe:interne léa', team)).toBe(
			'equipe:interne equipe:"Produit web" léa',
		)
	})

	it('recognizes a value typed without accent or capital', () => {
		const typed = 'equipe:"PRODUIT WEB" equipe:donnees'

		expect(hasFilter(parseQuery(typed), team)).toBe(true)
		expect(toggleFilter(typed, { field: 'team', value: 'Données' })).toBe(
			'equipe:"PRODUIT WEB"',
		)
	})

	it('does not mix up two fields that hold the same value', () => {
		expect(
			hasFilter(parseQuery('acteur:boutique-api'), {
				field: 'resource',
				value: 'boutique-api',
			}),
		).toBe(false)
	})
})
