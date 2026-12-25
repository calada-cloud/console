import { describe, expect, it } from 'vitest'
import { NotFound } from '#/shared/domain/errors'
import { type TeamId, teamId } from '#/shared/domain/identifiers'
import { resourceKinds } from '#/shared/domain/resources'
import type { QuotasPort } from '../domain/quotas.port'

export function describeQuotasPort(
	adapter: string,
	createFixture: () => { readonly port: QuotasPort; readonly team: TeamId },
): void {
	describe(`QuotasPort: ${adapter}`, () => {
		it.each(resourceKinds)(
			'gives the limit of %s and the services that use it',
			async (kind) => {
				const { port, team } = createFixture()

				const { limit, used, consumers } = await port.get(team)

				expect(limit[kind]).toBeGreaterThan(0)
				expect(used[kind]).toBe(
					consumers.reduce((sum, { resources }) => sum + resources[kind], 0),
				)
			},
		)

		it('refuses an unknown team', async () => {
			await expect(createFixture().port.get(teamId('unknown'))).rejects.toThrow(
				NotFound,
			)
		})
	})
}
