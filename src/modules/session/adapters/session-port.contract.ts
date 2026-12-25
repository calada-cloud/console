import { describe, expect, it } from 'vitest'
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

		it('rejects an aborted request', async () => {
			const controller = new AbortController()
			controller.abort()

			await expect(
				createPort('developer').current(controller.signal),
			).rejects.toThrow('aborted')
		})
	})
}
