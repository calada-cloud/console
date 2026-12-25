import { describe, expect, it } from 'vitest'
import { NotFound } from '#/shared/domain/errors'
import { type ProjectId, projectId } from '#/shared/domain/identifiers'
import type { ServicesPort } from '../domain/services.port'

interface Fixture {
	readonly port: ServicesPort
	readonly project: ProjectId
	readonly emptyProject: ProjectId
}

export function describeServicesPort(
	adapter: string,
	createFixture: () => Fixture,
): void {
	describe(`ServicesPort: ${adapter}`, () => {
		it('lists the services of a project under unique names', async () => {
			const { port, project } = createFixture()

			const names = (await port.list(project)).map(({ name }) => name)

			expect(names.length).toBeGreaterThan(0)
			expect(new Set(names).size).toBe(names.length)
		})

		it('says whether each service is ready', async () => {
			const { port, project } = createFixture()

			for (const { conditions } of await port.list(project))
				expect(conditions).toContainEqual(
					expect.objectContaining({ type: 'Ready' }),
				)
		})

		it('returns an empty list for a new project', async () => {
			const { port, emptyProject } = createFixture()

			expect(await port.list(emptyProject)).toEqual([])
		})

		it('refuses an unknown project', async () => {
			await expect(
				createFixture().port.list(projectId('unknown')),
			).rejects.toThrow(NotFound)
		})
	})
}
