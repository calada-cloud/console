import type { NamedField } from './domain/create-team'
import type { MemberRole } from './domain/team'

const counted = (count: number, one: string, many: string) =>
	`${count} ${count > 1 ? many : one}`

export const texts = {
	loading: "Chargement de l'équipe",
	summary: (members: number, projects: number, services: number | undefined) =>
		`${[
			counted(members, 'membre', 'membres'),
			counted(projects, 'projet', 'projets'),
			...(services === undefined
				? []
				: [counted(services, 'service', 'services')]),
		].join(', ')}.`,
	members: {
		title: 'Membres',
		name: 'Nom',
		role: 'Rôle',
		rights: 'Ce que ce rôle permet',
		rightsOf: {
			owner: 'Tout, et inviter des membres',
			developer: 'Créer, modifier, supprimer des services',
			viewer: 'Voir sans modifier',
		} satisfies Record<MemberRole, string>,
	},
	add: {
		open: 'Ajouter un membre',
		title: (team: string) => `Ajouter un membre à ${team}`,
		description:
			"La personne accède aux projets de l'équipe tout de suite, et garde ses autres équipes.",
		roles: {
			owner: 'Responsable',
			developer: 'Développement',
			viewer: 'Lecture',
		} satisfies Record<MemberRole, string>,
		done: (person: string, team: string) => `${person} a rejoint ${team}.`,
	},
	create: {
		open: 'Créer une équipe',
		title: (organization: string) => `Créer une équipe dans ${organization}`,
		description:
			"Elle démarre avec un projet vide et un petit quota, pris sur celui de l'organisation.",
		submit: "Créer l'équipe",
		fields: {
			team: "Nom de l'équipe",
			project: 'Nom du premier projet',
			owner: 'Responsable',
			ownerHint: 'Choisis une personne',
			people: 'Personnes déjà sur la plateforme',
		},
		pending: 'Création…',
		ownerMissing: "Choisis qui est responsable de l'équipe.",
		taken: {
			team: 'Une équipe porte déjà ce nom.',
			project: 'Un projet porte déjà ce nom.',
		} satisfies Record<NamedField, string>,
		failed: "Rien n'a été créé. Réessaie.",
	},
} as const
