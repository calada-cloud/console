import { describe, expect, it } from 'vitest'
import { isAvailable } from '../domain/catalog'
import type { CatalogPort } from '../domain/catalog.port'

export function describeCatalogPort(
	adapter: string,
	createPort: () => CatalogPort,
): void {
	describe(`CatalogPort: ${adapter}`, () => {
		it('lists each service once', async () => {
			const ids = (await createPort().list()).map(({ id }) => id)

			expect(ids.length).toBeGreaterThan(0)
			expect(new Set(ids).size).toBe(ids.length)
		})

		it('gives each field of a service its own id', async () => {
			for (const { fields } of (await createPort().list()).filter(
				isAvailable,
			)) {
				const ids = fields.map(({ id }) => id)
				expect(new Set(ids).size).toBe(ids.length)
			}
		})

		it('starts each choice on one of its options', async () => {
			for (const { fields } of (await createPort().list()).filter(isAvailable))
				for (const field of fields)
					if (field.type === 'choice')
						expect(field.options.map(({ value }) => value)).toContain(
							field.initial,
						)
		})
	})
}
