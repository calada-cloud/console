import { describe, expect, it } from 'vitest'
import { NotFound } from '#/shared/domain/errors'
import { type TeamId, teamId } from '#/shared/domain/identifiers'
import type { TeamsPort } from '../domain/teams.port'

export function describeTeamsPort(
	adapter: string,
	createFixture: () => { readonly port: TeamsPort; readonly team: TeamId },
): void {
	describe(`TeamsPort: ${adapter}`, () => {
		it('lists each member once', async () => {
			const { port, team } = createFixture()

			const ids = (await port.members(team)).map(({ id }) => id)

			expect(ids.length).toBeGreaterThan(0)
			expect(new Set(ids).size).toBe(ids.length)
		})

		it('refuses an unknown team', async () => {
			await expect(
				createFixture().port.members(teamId('unknown')),
			).rejects.toThrow(NotFound)
		})
	})
}
