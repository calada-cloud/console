import type { OrganizationRole } from './domain/organization'

const counted = (count: number, one: string, many: string) =>
	`${count} ${count > 1 ? many : one}`

const roles = {
	owner: 'Responsable',
	member: 'Membre',
} as const satisfies Record<OrganizationRole, string>

export const texts = {
	teamCount: (count: number) => counted(count, 'équipe', 'équipes'),
	projectCount: (count: number) => counted(count, 'projet', 'projets'),
	memberCount: (count: number) => counted(count, 'membre', 'membres'),
	serviceCount: (count: number) => counted(count, 'service', 'services'),
	roles,
	teams: {
		title: 'Équipes',
		loading: 'Chargement des équipes',
		failed: 'Les équipes ne sont pas arrivées.',
		empty: "Aucune équipe pour l'instant.",
		emptyForManager:
			"Aucune équipe pour l'instant. Crée la première : elle arrive avec un projet.",
	},
	members: {
		title: 'Membres',
		loading: 'Chargement des membres',
		failed: 'Les membres ne sont pas arrivés.',
		empty:
			"Aucun membre pour l'instant. Ajoute un responsable : cette personne pourra créer des équipes et inviter des membres.",
		noOwner:
			"Cette organisation n'a pas de responsable. L'équipe infra s'en occupe.",
		name: 'Nom',
		role: 'Rôle',
		rights: 'Ce que ce rôle permet',
		rightsOf: {
			owner: 'Créer des équipes, régler leurs quotas, inviter des membres',
			member: 'Voir sans modifier',
		} satisfies Record<OrganizationRole, string>,
		roleOf: (person: string) => `Rôle de ${person}`,
		roleChanged: (person: string, role: OrganizationRole) =>
			`Rôle de ${person} : ${roles[role]}.`,
		roleUnchanged: "Le rôle n'a pas changé. Réessaie.",
	},
	add: {
		open: 'Ajouter un membre',
		title: (organization: string) => `Ajouter un membre à ${organization}`,
		description:
			"La personne voit l'organisation. Pour lui ouvrir des projets, ajoute-la aussi à une équipe.",
		done: (person: string, organization: string) =>
			`${person} a rejoint ${organization}.`,
	},
	person: {
		loading: 'Chargement des personnes',
		failed: 'Les personnes ne sont pas arrivées.',
		label: 'Personne',
		placeholder: 'Choisis une personne',
		group: 'Personnes déjà sur la plateforme',
		missing: 'Choisis une personne.',
		nobodyLeft: 'Toutes les personnes de la plateforme sont déjà membres.',
		submit: 'Ajouter',
		pending: 'Ajout…',
		already: 'Cette personne est déjà membre.',
		failedToAdd: "Personne n'a été ajouté. Réessaie.",
	},
	create: {
		open: 'Créer une organisation',
		title: 'Créer une organisation',
		description:
			'Elle démarre vide. Tu lui donneras un quota, des équipes et un responsable sur sa page.',
		name: "Nom de l'organisation",
		submit: "Créer l'organisation",
		pending: 'Création…',
		taken: 'Une organisation porte déjà ce nom.',
		failed: "Rien n'a été créé. Réessaie.",
	},
} as const
