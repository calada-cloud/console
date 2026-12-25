import { describe, expect, it } from 'vitest'
import { NotFound } from '#/shared/domain/errors'
import { type ProjectId, projectId } from '#/shared/domain/identifiers'
import type { AuditPort } from '../domain/audit.port'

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

		it('refuses an unknown project', async () => {
			await expect(
				createFixture().port.recent(projectId('unknown')),
			).rejects.toThrow(NotFound)
		})
	})
}
