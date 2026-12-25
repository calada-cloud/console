import { describe, expect, it } from 'vitest'
import { NotFound } from '#/shared/domain/errors'
import {
	type OrganizationId,
	organizationId,
	type TeamId,
	teamId,
} from '#/shared/domain/identifiers'
import { resourceKinds } from '#/shared/domain/resources'
import { LimitRefused, sharedOut, toDistribute } from '../domain/quota'
import type { QuotasPort } from '../domain/quotas.port'

export function describeQuotasPort(
	adapter: string,
	createFixture: () => {
		readonly port: QuotasPort
		readonly team: TeamId
		/** The organization of the team, with something left to give. */
		readonly organization: OrganizationId
	},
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
			await expect(
				port.ofOrganization(organizationId('unknown')),
			).rejects.toThrow(NotFound)
		})

		it('gives the quota of an organization with those of its teams', async () => {
			const { port, team, organization } = createFixture()

			const quota = await port.ofOrganization(organization)

			expect(quota.teams).toContainEqual({ team, quota: await port.get(team) })
			expect(await port.everyOrganization()).toContainEqual(quota)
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

		it('gives a team what its organization has left, and no more', async () => {
			const { port, team, organization } = createFixture()
			const { limit } = await port.get(team)
			const { limit: total, teams } = await port.ofOrganization(organization)
			const free = toDistribute(
				total,
				teams.map(({ quota }) => quota.limit),
			)
			const largest = { ...limit, cpu: limit.cpu + free.cpu }

			await expect(
				port.setLimit(team, { ...largest, cpu: largest.cpu + 1 }),
			).rejects.toThrow(LimitRefused)
			await port.setLimit(team, largest)

			expect((await port.get(team)).limit).toEqual(largest)
		})

		it('changes the limit of an organization, never below what its teams have', async () => {
			const { port, organization } = createFixture()
			const { limit, used } = sharedOut(await port.ofOrganization(organization))
			const set = (memory: number) =>
				port.setOrganizationLimit(organization, { ...limit, memory })

			await expect(set(used.memory - 1)).rejects.toThrow(LimitRefused)
			await expect(set(limit.memory * 1_000)).rejects.toThrow(LimitRefused)
			await set(used.memory)

			expect((await port.ofOrganization(organization)).limit).toEqual({
				...limit,
				memory: used.memory,
			})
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
