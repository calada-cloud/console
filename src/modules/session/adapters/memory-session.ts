import type { MemorySandbox } from '#/modules/sandbox/adapters/memory-sandbox'
import { NotFound } from '#/shared/domain/errors'
import { projectId, teamId } from '#/shared/domain/identifiers'
import type { Project, Role, User } from '../domain/session'
import type { SessionPort } from '../domain/session.port'

interface SampleUser extends User {
	readonly role: Role
}

export const sampleUsers = [
	{
		id: 'samira.benali',
		name: 'Samira Benali',
		title: 'Équipe infra',
		role: 'infra',
	},
	{
		id: 'lea.martin',
		name: 'Léa Martin',
		title: 'Développeuse',
		role: 'developer',
	},
] as const satisfies readonly SampleUser[]

const boutique: Project = {
	id: projectId('boutique'),
	name: 'Boutique',
	team: { id: teamId('produit-web'), name: 'Produit web' },
}

export function createMemorySession(
	sandbox: Pick<MemorySandbox, 'read' | 'respond'>,
): SessionPort {
	return {
		current: (signal) =>
			sandbox.respond(
				'session.current',
				() => {
					const { accountId } = sandbox.read()
					const user = sampleUsers.find(({ id }) => id === accountId)
					if (!user) throw new NotFound()
					return {
						user,
						role: user.role,
						projects: [boutique],
						currentProject: boutique,
					}
				},
				signal,
			),
	}
}
