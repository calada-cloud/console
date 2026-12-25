import { describe, expect, it } from 'vitest'
import {
	organizationId,
	parseServiceName,
	projectId,
	slugOf,
	teamId,
	unusedSlug,
} from './identifiers'

describe.each([
	['organization', organizationId],
	['project', projectId],
	['team', teamId],
])('%s id', (_, parse) => {
	it.each(['boutique', 'produit-web', 'a', 'a'.repeat(63)])(
		'accepts %s',
		(value) => {
			expect(parse(value)).toBe(value)
		},
	)

	it.each(['', 'Boutique', '-web', 'web-', 'a b', 'a'.repeat(64)])(
		'rejects "%s"',
		(value) => {
			expect(() => parse(value)).toThrow(TypeError)
		},
	)
})

describe('parseServiceName', () => {
	it('keeps a valid name and ignores the others', () => {
		expect(parseServiceName('commandes-db')).toBe('commandes-db')
		expect(parseServiceName('Commandes db')).toBeUndefined()
	})
})

describe('slugOf', () => {
	it.each([
		['Produit web', 'produit-web'],
		["  L'équipe Été, 2027 ", 'l-equipe-ete-2027'],
		['!!!', undefined],
		['a'.repeat(64), undefined],
	])('turns "%s" into %s', (name, slug) => {
		expect(slugOf(name)).toBe(slug)
	})
})

describe('unusedSlug', () => {
	it('adds the first number that is free', () => {
		expect(unusedSlug('web', new Set())).toBe('web')
		expect(unusedSlug('web', new Set(['web', 'web-2']))).toBe('web-3')
	})
})
