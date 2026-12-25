import { describe, expect, it } from 'vitest'
import { parseServiceName, serviceName } from '#/shared/domain/identifiers'
import { suggestedCopyName } from './restore'

describe('suggestedCopyName', () => {
	it('names the copy after its source', () => {
		expect(suggestedCopyName(serviceName('boutique-db'))).toBe(
			'boutique-db-copie',
		)
	})

	it('stays a valid name when the source is very long', () => {
		const copy = suggestedCopyName(serviceName('a'.repeat(63)))

		expect(copy).toHaveLength(63)
		expect(parseServiceName(copy)).toBe(copy)
	})
})
