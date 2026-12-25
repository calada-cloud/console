import type {
	Organization,
	OrganizationDetails,
	OrganizationMember,
} from '#/modules/organizations/domain/organization'
import {
	distinctPeople,
	type Person,
} from '#/modules/organizations/domain/people'
import { NotFound } from '#/shared/domain/errors'
import {
	type OrganizationId,
	organizationId,
	type ProjectId,
	projectId,
	type TeamId,
	teamId,
} from '#/shared/domain/identifiers'
import type { Member, MemberRole, Team } from '../domain/team'
import { teamOfProject } from '../domain/team'

const exemple: Organization = {
	id: organizationId('exemple'),
	name: 'Exemple',
}

const exempleLabo: Organization = {
	id: organizationId('exemple-labo'),
	name: 'Exemple Labo',
}

const member = (
	id: string,
	name: string,
	title: string,
	role: MemberRole = 'developer',
): Member => ({ id, name, title, role })

const project = (id: string, name: string) => ({ id: projectId(id), name })

const sampleTeams: readonly Team[] = [
	{
		id: teamId('produit-web'),
		name: 'Produit web',
		organization: exemple,
		projects: [project('boutique', 'Boutique')],
		members: [
			member('karim.haddad', 'Karim Haddad', 'Responsable', 'owner'),
			member('lea.martin', 'Léa Martin', 'Développeuse'),
			member('tom.nguyen', 'Tom Nguyen', 'Développeur'),
			member('ines.robert', 'Inès Robert', 'Développeuse'),
			member('paul.girard', 'Paul Girard', 'Lecteur', 'viewer'),
		],
	},
	{
		id: teamId('donnees'),
		name: 'Données',
		organization: exemple,
		projects: [project('ventes', 'Ventes'), project('entrepot', 'Entrepôt')],
		members: [
			member('marc.lefort', 'Marc Lefort', 'Responsable', 'owner'),
			member('nadia.cherif', 'Nadia Cherif', 'Développeuse'),
			member('olivier.roux', 'Olivier Roux', 'Développeur'),
			member('sophie.lambert', 'Sophie Lambert', 'Développeuse'),
			member('yanis.morel', 'Yanis Morel', 'Développeur'),
			member('claire.dubois', 'Claire Dubois', 'Développeuse'),
			member('antoine.petit', 'Antoine Petit', 'Développeur'),
			member('fatou.diallo', 'Fatou Diallo', 'Lectrice', 'viewer'),
			member('lucas.bernard', 'Lucas Bernard', 'Lecteur', 'viewer'),
		],
	},
	{
		id: teamId('recherche'),
		name: 'Recherche',
		organization: exempleLabo,
		projects: [project('prototype', 'Prototype'), project('corpus', 'Corpus')],
		members: [
			member('julie.caron', 'Julie Caron', 'Responsable', 'owner'),
			member('mehdi.aziz', 'Mehdi Aziz', 'Développeur'),
			member('emma.fournier', 'Emma Fournier', 'Développeuse'),
			member('pierre.garnier', 'Pierre Garnier', 'Développeur'),
			member('lina.costa', 'Lina Costa', 'Développeuse'),
			member('helene.marchand', 'Hélène Marchand', 'Lectrice', 'viewer'),
		],
	},
	{
		id: teamId('interne'),
		name: 'Interne',
		organization: exemple,
		projects: [project('intranet', 'Intranet')],
		members: [
			member('hugo.blanc', 'Hugo Blanc', 'Responsable', 'owner'),
			member('sarah.cohen', 'Sarah Cohen', 'Développeuse'),
			member('nicolas.faure', 'Nicolas Faure', 'Lecteur', 'viewer'),
		],
	},
]

/** One of the owners of its teams answers for each sample organization. */
const sampleOwners = new Set(['karim.haddad', 'julie.caron'])

const sampleOrganizations: readonly OrganizationDetails[] = [
	exemple,
	exempleLabo,
].map((organization) => ({
	...organization,
	members: distinctPeople(
		sampleTeams
			.filter((team) => team.organization === organization)
			.flatMap(({ members }) => members),
	).map((person) => ({
		...person,
		role: sampleOwners.has(person.id) ? 'owner' : 'member',
	})),
}))

/** Whoever leaves an organization stays on the platform. */
const samplePeople = distinctPeople(
	sampleOrganizations.flatMap(({ members }) => members),
)

/** Who works where. The other memory adapters read it, so that they agree. */
export interface MemoryDirectory {
	people(): readonly Person[]
	person(id: string): Person
	organizations(): readonly OrganizationDetails[]
	organization(id: OrganizationId): OrganizationDetails
	addOrganization(organization: Organization): OrganizationDetails
	renameOrganization(id: OrganizationId, name: string): OrganizationDetails
	removeOrganization(id: OrganizationId): void
	/** Adds the person, or changes their role. */
	setOrganizationMember(
		id: OrganizationId,
		member: OrganizationMember,
	): OrganizationDetails
	/** Takes the person out of the teams of the organization too. */
	removeOrganizationMember(
		id: OrganizationId,
		person: Person,
	): OrganizationDetails
	teams(): readonly Team[]
	team(id: TeamId): Team
	teamOf(project: ProjectId): Team
	/** The members of a team belong to its organization. */
	add(team: Team): void
	addMember(id: TeamId, member: Member): Team
}

function known<Value>(value: Value | undefined): Value {
	if (value === undefined) throw new NotFound()
	return value
}

function without<Who extends Person>(
	members: readonly Who[],
	{ id }: Person,
): readonly Who[] {
	return members.filter((member) => member.id !== id)
}

export function createMemoryDirectory(): MemoryDirectory {
	let teams = sampleTeams
	let organizations = sampleOrganizations

	const organizationWith = (id: OrganizationId) =>
		known(organizations.find((organization) => organization.id === id))
	const teamWith = (id: TeamId) => known(teams.find((team) => team.id === id))

	const changeOrganization = (
		id: OrganizationId,
		change: Partial<Pick<OrganizationDetails, 'name' | 'members'>>,
	) => {
		const organization = organizationWith(id)
		const changed = { ...organization, ...change }
		organizations = organizations.map((other) =>
			other === organization ? changed : other,
		)
		return changed
	}
	const changeTeamsOf = (
		id: OrganizationId,
		change: (team: Team) => Partial<Team>,
	) => {
		teams = teams.map((team) =>
			team.organization.id === id ? { ...team, ...change(team) } : team,
		)
	}
	const setOrganizationMember = (
		id: OrganizationId,
		member: OrganizationMember,
	) =>
		changeOrganization(id, {
			members: [...without(organizationWith(id).members, member), member],
		})
	const join = (id: OrganizationId, { id: person, name }: Person) => {
		if (organizationWith(id).members.every((member) => member.id !== person))
			setOrganizationMember(id, { id: person, name, role: 'member' })
	}

	return {
		people: () => samplePeople,
		person: (id) => known(samplePeople.find((person) => person.id === id)),
		organizations: () => organizations,
		organization: organizationWith,
		addOrganization: (organization) => {
			const added = { ...organization, members: [] }
			organizations = [...organizations, added]
			return added
		},
		renameOrganization: (id, name) => {
			changeTeamsOf(id, () => ({ organization: { id, name } }))
			return changeOrganization(id, { name })
		},
		removeOrganization: (id) => {
			const removed = organizationWith(id)
			organizations = organizations.filter((other) => other !== removed)
		},
		setOrganizationMember,
		removeOrganizationMember: (id, person) => {
			changeTeamsOf(id, ({ members }) => ({
				members: without(members, person),
			}))
			return changeOrganization(id, {
				members: without(organizationWith(id).members, person),
			})
		},
		teams: () => teams,
		team: teamWith,
		teamOf: (id) => known(teamOfProject(teams, id)),
		add: (team) => {
			teams = [...teams, team]
			for (const member of team.members) join(team.organization.id, member)
		},
		addMember: (id, newMember) => {
			const team = teamWith(id)
			const changed = { ...team, members: [...team.members, newMember] }
			teams = teams.map((other) => (other === team ? changed : other))
			join(team.organization.id, newMember)
			return changed
		},
	}
}
