import type { MemorySandbox } from '#/modules/sandbox/adapters/memory-sandbox'
import { NotFound } from '#/shared/domain/errors'
import { organizationId, projectId, teamId } from '#/shared/domain/identifiers'
import type { Organization, Project, Role, User } from '../domain/session'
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

const exemple: Organization = {
	id: organizationId('exemple'),
	name: 'Exemple',
}

const boutique: Project = {
	id: projectId('boutique'),
	name: 'Boutique',
	organization: exemple,
	team: { id: teamId('produit-web'), name: 'Produit web' },
}

const ventes: Project = {
	id: projectId('ventes'),
	name: 'Ventes',
	organization: exemple,
	team: { id: teamId('donnees'), name: 'Données' },
}

const prototype: Project = {
	id: projectId('prototype'),
	name: 'Prototype',
	organization: { id: organizationId('exemple-labo'), name: 'Exemple Labo' },
	team: { id: teamId('innovation'), name: 'Innovation' },
}

const projectsByRole = {
	infra: [boutique, ventes, prototype],
	developer: [boutique],
} as const satisfies Record<Role, readonly Project[]>

interface Options {
	readonly sandbox: Pick<MemorySandbox, 'read' | 'respond'>
	readonly storage: Pick<Storage, 'getItem' | 'setItem'>
}

export function createMemorySession({
	sandbox,
	storage,
}: Options): SessionPort {
	const signedIn = () => {
		const { accountId } = sandbox.read()
		const user = sampleUsers.find(({ id }) => id === accountId)
		if (!user) throw new NotFound()
		return { user, projects: projectsByRole[user.role] }
	}
	const openedKey = (userId: string) => `calada.session.${userId}.project`

	return {
		current: (signal) =>
			sandbox.respond(
				'session.current',
				() => {
					const { user, projects } = signedIn()
					const opened = storage.getItem(openedKey(user.id))
					return {
						user,
						role: user.role,
						projects,
						currentProject:
							projects.find(({ id }) => id === opened) ?? projects[0],
					}
				},
				signal,
			),
		openProject: (project) =>
			sandbox.respond('session.openProject', () => {
				const { user, projects } = signedIn()
				if (!projects.some(({ id }) => id === project)) throw new NotFound()
				storage.setItem(openedKey(user.id), project)
			}),
	}
}
