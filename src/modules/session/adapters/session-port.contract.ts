import { describe, expect, it } from 'vitest'
import { NotFound } from '#/shared/domain/errors'
import { projectId } from '#/shared/domain/identifiers'
import type { Role } from '../domain/session'
import type { SessionPort } from '../domain/session.port'

export function describeSessionPort(
	adapter: string,
	createPort: (signedInAs: Role) => SessionPort,
): void {
	describe(`SessionPort: ${adapter}`, () => {
		it.each<Role>(['infra', 'developer'])(
			'returns who is signed in as %s',
			async (role) => {
				const session = await createPort(role).current()

				expect(session.role).toBe(role)
				expect(session.user.name).not.toBe('')
			},
		)

		it('places the current project among the reachable ones', async () => {
			const session = await createPort('developer').current()

			expect(session.projects).toContainEqual(session.currentProject)
		})

		it('remembers the last opened project', async () => {
			const port = createPort('infra')
			const { projects, currentProject } = await port.current()
			const other = projects.find(({ id }) => id !== currentProject.id)
			if (!other) throw new Error('The infra account needs two projects')

			await port.openProject(other.id)

			expect((await port.current()).currentProject).toEqual(other)
		})

		it('refuses to open an unknown project', async () => {
			await expect(
				createPort('developer').openProject(projectId('unknown')),
			).rejects.toThrow(NotFound)
		})

		it('rejects an aborted request', async () => {
			const controller = new AbortController()
			controller.abort()

			await expect(
				createPort('developer').current(controller.signal),
			).rejects.toThrow('aborted')
		})
	})
}
