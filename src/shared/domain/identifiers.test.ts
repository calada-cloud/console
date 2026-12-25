import { describe, expect, it } from 'vitest'
import { organizationId, projectId, teamId } from './identifiers'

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
