import type { DisplayNameProblem, NamedField } from './domain/create-team'
import type { MemberRole } from './domain/team'

const counted = (count: number, one: string, many: string) =>
	`${count} ${count > 1 ? many : one}`

export const texts = {
	back: 'Toutes les équipes',
	loading: "Chargement de l'équipe",
	peopleFailed: 'Les équipes ne sont pas arrivées.',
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
		person: 'Personne',
		personHint: 'Choisis une personne',
		people: 'Personnes déjà sur la plateforme',
		personMissing: 'Choisis une personne.',
		roles: {
			owner: 'Responsable',
			developer: 'Développement',
			viewer: 'Lecture',
		} satisfies Record<MemberRole, string>,
		nobodyLeft:
			"Toutes les personnes de la plateforme sont déjà dans l'équipe.",
		submit: 'Ajouter',
		pending: 'Ajout…',
		done: (person: string, team: string) => `${person} a rejoint ${team}.`,
		already: "Cette personne est déjà dans l'équipe.",
		failed: "Personne n'a été ajouté. Réessaie.",
	},
	create: {
		loading: 'Chargement des équipes',
		team: {
			open: 'Créer une équipe',
			title: 'Créer une équipe',
			description:
				'Elle démarre avec un projet vide et un petit quota, que tu pourras changer sur sa page.',
			submit: "Créer l'équipe",
		},
		organization: {
			open: 'Créer une organisation',
			title: 'Créer une organisation',
			description:
				'Une organisation regroupe des équipes. Elle démarre avec une première équipe et son projet.',
			submit: "Créer l'organisation",
		},
		fields: {
			organization: 'Organisation',
			organizationName: "Nom de l'organisation",
			organizations: 'Organisations',
			team: "Nom de l'équipe",
			firstTeam: 'Nom de la première équipe',
			project: 'Nom du premier projet',
			owner: 'Responsable',
			ownerHint: 'Choisis une personne',
			people: 'Personnes déjà sur la plateforme',
		},
		pending: 'Création…',
		done: (team: string) => `L'équipe ${team} est créée.`,
		problems: {
			missing: 'Donne un nom.',
			invalid:
				'Utilise au moins une lettre ou un chiffre, et 63 caractères au plus.',
		} satisfies Record<DisplayNameProblem, string>,
		ownerMissing: "Choisis qui est responsable de l'équipe.",
		taken: {
			organization: 'Une organisation porte déjà ce nom.',
			team: 'Une équipe porte déjà ce nom.',
			project: 'Un projet porte déjà ce nom.',
		} satisfies Record<NamedField, string>,
		failed: "Rien n'a été créé. Réessaie.",
	},
} as const
