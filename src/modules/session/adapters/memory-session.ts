import type { MemorySandbox } from '#/modules/sandbox/adapters/memory-sandbox'
import type { MemoryDirectory } from '#/modules/teams/adapters/memory-directory'
import { NoOrganization, NotFound } from '#/shared/domain/errors'
import type {
	Project,
	ReachableOrganization,
	Role,
	User,
} from '../domain/session'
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
	{
		id: 'karim.haddad',
		name: 'Karim Haddad',
		title: "Responsable d'Exemple",
		role: 'developer',
	},
	{
		id: 'marc.lefort',
		name: 'Marc Lefort',
		title: "Responsable de l'équipe Données",
		role: 'developer',
	},
	{
		id: 'paul.girard',
		name: 'Paul Girard',
		title: 'En lecture dans Produit web',
		role: 'developer',
	},
] as const satisfies readonly SampleUser[]

interface Options {
	readonly sandbox: Pick<MemorySandbox, 'read' | 'respond'>
	readonly storage: Pick<Storage, 'getItem' | 'setItem'>
	readonly directory: Pick<MemoryDirectory, 'organizations' | 'teams'>
}

export function createMemorySession({
	sandbox,
	storage,
	directory,
}: Options): SessionPort {
	/** The infra team reaches every project, the others the projects of their teams. */
	const projectsOf = ({ id, role }: SampleUser): readonly Project[] =>
		directory
			.teams()
			.flatMap(({ members, organization, projects, ...team }) => {
				const member = members.find((candidate) => candidate.id === id)
				return role === 'infra' || member
					? projects.map((project) => ({
							...project,
							organization,
							team: { id: team.id, name: team.name },
							memberRole: member?.role,
						}))
					: []
			})
	/** The infra team manages every organization, the others see the ones they belong to. */
	const organizationsOf = ({
		id: person,
		role,
	}: SampleUser): readonly ReachableOrganization[] =>
		directory.organizations().flatMap(({ id, name, members }) => {
			const membership = members.find((member) => member.id === person)
			return role === 'infra' || membership
				? [
						{
							id,
							name,
							manages: role === 'infra' || membership?.role === 'owner',
						},
					]
				: []
		})

	const signedIn = () => {
		const { accountId } = sandbox.read()
		const user = sampleUsers.find(({ id }) => id === accountId)
		if (!user) throw new NotFound()
		return { user, projects: projectsOf(user) }
	}
	const openedKey = (userId: string) => `calada.session.${userId}.project`

	return {
		current: (signal) =>
			sandbox.respond(
				'session.current',
				() => {
					const { user, projects } = signedIn()
					const opened = storage.getItem(openedKey(user.id))
					const currentProject =
						projects.find(({ id }) => id === opened) ?? projects[0]
					const [organization, ...others] = organizationsOf(user)
					if (!organization) throw new NoOrganization()
					return {
						user,
						role: user.role,
						organizations: [organization, ...others],
						projects,
						currentProject,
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
