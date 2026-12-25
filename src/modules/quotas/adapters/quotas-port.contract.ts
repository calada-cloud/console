import { describe, expect, it } from 'vitest'
import { NotFound } from '#/shared/domain/errors'
import { type TeamId, teamId } from '#/shared/domain/identifiers'
import { resourceKinds } from '#/shared/domain/resources'
import { LimitRefused } from '../domain/quota'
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
			const { port } = createFixture()

			await expect(port.get(teamId('unknown'))).rejects.toThrow(NotFound)
			await expect(port.rules(teamId('unknown'))).rejects.toThrow(NotFound)
		})

		it('lists the quota of every team', async () => {
			const { port, team } = createFixture()

			expect(await port.everyTeam()).toContainEqual({
				team,
				quota: await port.get(team),
			})
		})

		it('changes a limit, never below what is used', async () => {
			const { port, team } = createFixture()
			const { limit, used } = await port.get(team)

			await port.setLimit(team, { ...limit, memory: used.memory })
			await expect(
				port.setLimit(team, { ...limit, memory: used.memory - 1 }),
			).rejects.toThrow(LimitRefused)

			expect((await port.get(team)).limit).toEqual({
				...limit,
				memory: used.memory,
			})
		})

		it('refuses to grant more than the platform has', async () => {
			const { port, team } = createFixture()
			const { limit } = await port.get(team)

			await expect(
				port.setLimit(team, { ...limit, cpu: limit.cpu * 1_000 }),
			).rejects.toThrow(LimitRefused)
		})

		it('changes one rule of one team', async () => {
			const { port, team } = createFixture()
			const modes = async () =>
				(await port.rules(team)).map(({ subject, mode }) => [subject, mode])
			const before = await modes()

			await port.setRule(team, 'storage', 'limited')
			expect(await modes()).toEqual(
				before.map(([subject, mode]) => [
					subject,
					subject === 'storage' ? 'limited' : mode,
				]),
			)
			await port.setRule(team, 'storage', 'free')
			expect(await modes()).toEqual(before)
		})
	})
}
