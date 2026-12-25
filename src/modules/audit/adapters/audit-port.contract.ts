import { describe, expect, it } from 'vitest'
import { NotFound } from '#/shared/domain/errors'
import { type ProjectId, projectId } from '#/shared/domain/identifiers'
import type { AuditPort } from '../domain/audit.port'
import { countRefusals, isRefusal } from '../domain/audit-entry'

export function describeAuditPort(
	adapter: string,
	createFixture: () => {
		readonly port: AuditPort
		readonly project: ProjectId
	},
): void {
	describe(`AuditPort: ${adapter}`, () => {
		it('lists the last changes, newest first', async () => {
			const { port, project } = createFixture()

			const times = (await port.recent(project)).map(({ at }) => at.getTime())

			expect(times.length).toBeGreaterThan(1)
			expect(times).toEqual(times.toSorted((a, b) => b - a))
		})

		it('keeps the refusals out of the changes of a project', async () => {
			const { port, project } = createFixture()

			expect((await port.recent(project)).some(isRefusal)).toBe(false)
		})

		it('lists the last entries of the platform, newest first', async () => {
			const { port, project } = createFixture()

			const latest = await port.latest()
			const times = latest.map(({ at }) => at.getTime())

			expect(times).toEqual(times.toSorted((a, b) => b - a))
			expect(latest).toEqual(
				expect.arrayContaining([...(await port.recent(project))]),
			)
		})

		it('counts what was refused during the last day', async () => {
			const { port } = createFixture()
			const yesterday = new Date(Date.now() - 24 * 60 * 60_000)

			expect(await port.refusals()).toEqual(
				countRefusals(await port.latest(), yesterday),
			)
		})

		it('refuses an unknown project', async () => {
			await expect(
				createFixture().port.recent(projectId('unknown')),
			).rejects.toThrow(NotFound)
		})
	})
}
