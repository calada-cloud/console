import { describe, expect, it } from 'vitest'
import { resourceKinds } from '#/shared/domain/resources'
import type { PlatformPort } from '../domain/platform.port'

export function describePlatformPort(
	adapter: string,
	createPort: () => PlatformPort,
): void {
	describe(`PlatformPort: ${adapter}`, () => {
		it('names each machine once', async () => {
			const { machines } = await createPort().get()
			const names = machines.map(({ name }) => name)

			expect(names.length).toBeGreaterThan(0)
			expect(new Set(names).size).toBe(names.length)
		})

		it.each(resourceKinds)(
			'uses no more %s than a machine has',
			async (kind) => {
				for (const { used, capacity } of (await createPort().get()).machines)
					expect(used[kind]).toBeLessThanOrEqual(capacity[kind])
			},
		)

		it('gives the memory of the last days, oldest first', async () => {
			const { memoryHistory } = await createPort().get()
			const times = memoryHistory.map(({ at }) => at.getTime())

			expect(times.length).toBeGreaterThan(1)
			expect(times).toEqual(times.toSorted((a, b) => a - b))
		})
	})
}
