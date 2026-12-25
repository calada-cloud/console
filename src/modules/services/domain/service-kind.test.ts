import { describe, expect, it } from 'vitest'
import { parseServiceKind, serviceKinds } from './service-kind'

describe('parseServiceKind', () => {
	it.each(serviceKinds)('reads %s', (kind) => {
		expect(parseServiceKind(kind)).toBe(kind)
	})

	it.each(['mysql', '', 3, undefined])('ignores %s', (value) => {
		expect(parseServiceKind(value)).toBeUndefined()
	})
})
