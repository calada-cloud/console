import type { Organization } from '#/modules/session/domain/session'
import { NotFound } from '#/shared/domain/errors'
import {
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

/** Who works where. The other memory adapters read it, so that they agree. */
export interface MemoryDirectory {
	teams(): readonly Team[]
	team(id: TeamId): Team
	teamOf(project: ProjectId): Team
	add(team: Team): void
	addMember(id: TeamId, member: Member): Team
}

export function createMemoryDirectory(): MemoryDirectory {
	let teams = sampleTeams
	const known = (team: Team | undefined): Team => {
		if (!team) throw new NotFound()
		return team
	}

	const teamWith = (id: TeamId) => known(teams.find((team) => team.id === id))

	return {
		teams: () => teams,
		team: teamWith,
		teamOf: (id) => known(teamOfProject(teams, id)),
		add: (team) => {
			teams = [...teams, team]
		},
		addMember: (id, newMember) => {
			const team = teamWith(id)
			const changed = { ...team, members: [...team.members, newMember] }
			teams = teams.map((other) => (other === team ? changed : other))
			return changed
		},
	}
}
