import { describe, expect, it } from 'vitest'
import { projectId, teamId } from './identifiers'

describe('identifiers', () => {
	it.each(['boutique', 'produit-web', 'a', 'a'.repeat(63)])(
		'accepts %s',
		(value) => {
			expect(projectId(value)).toBe(value)
			expect(teamId(value)).toBe(value)
		},
	)

	it.each(['', 'Boutique', '-web', 'web-', 'a b', 'a'.repeat(64)])(
		'rejects "%s"',
		(value) => {
			expect(() => projectId(value)).toThrow(TypeError)
			expect(() => teamId(value)).toThrow(TypeError)
		},
	)
})
