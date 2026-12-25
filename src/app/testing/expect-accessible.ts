import axe from 'axe-core'
import { expect } from 'vitest'

export async function expectAccessible(): Promise<void> {
	const { violations } = await axe.run(document, {
		rules: { 'color-contrast': { enabled: false } },
	})
	expect(violations.map(({ id, nodes }) => ({ id, nodes }))).toEqual([])
}
