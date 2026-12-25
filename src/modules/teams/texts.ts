import { ofName } from '#/shared/domain/text'
import type { NamedField } from './domain/create-team'
import type { MemberRole } from './domain/team'

const counted = (count: number, one: string, many: string) =>
	`${count} ${count > 1 ? many : one}`

const list = new Intl.ListFormat('fr-FR')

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
		rightsOf: {
			owner: 'Tout, et inviter des membres',
			developer: 'Créer, modifier, supprimer des services',
			viewer: 'Voir sans modifier',
		} satisfies Record<MemberRole, string>,
		onlyOwner: (person: string) =>
			`Une équipe garde toujours un responsable. Pour changer le rôle ${ofName(person)} ou retirer cette personne, nomme d'abord quelqu'un d'autre.`,
	},
	roles: {
		owner: 'Responsable',
		developer: 'Développement',
		viewer: 'Lecture',
	} satisfies Record<MemberRole, string>,
	deletion: {
		notEmpty: (team: string, services: number, deleted: number) =>
			`Seule une équipe sans service peut être supprimée. ${team} a ${list.format(
				[
					...(services > 0 ? [counted(services, 'service', 'services')] : []),
					...(deleted > 0
						? [
								`${counted(deleted, 'service supprimé', 'services supprimés')} dont les données existent encore`,
							]
						: []),
				],
			)}.`,
		final: 'Une équipe supprimée ne peut pas être récupérée.',
		title: (team: string) => `Supprimer ${team} ?`,
		consequence: (
			projects: readonly string[],
			members: number,
			organization: string,
		) =>
			[
				'Tu ne pourras pas la récupérer.',
				projects.length > 1
					? `Ses projets ${list.format(projects)} sont supprimés aussi.`
					: `Son projet ${list.format(projects)} est supprimé aussi.`,
				members > 1
					? `Ses ${members} membres restent dans ${organization}.`
					: `Son membre reste dans ${organization}.`,
				"Son quota revient à l'organisation.",
			].join(' '),
		submit: "Supprimer l'équipe",
		pending: 'Suppression…',
		refused:
			"Elle a maintenant un service, ou les données d'un service supprimé. L'équipe n'a pas été supprimée.",
		failed: "L'équipe n'a pas été supprimée. Réessaie.",
	},
	add: {
		open: 'Ajouter un membre',
		title: (team: string) => `Ajouter un membre à ${team}`,
		description:
			"La personne accède aux projets de l'équipe tout de suite, et garde ses autres équipes.",
		done: (person: string, team: string) => `${person} a rejoint ${team}.`,
	},
	remove: {
		title: (person: string, team: string) => `Retirer ${person} de ${team} ?`,
		description: (organization: string) =>
			`Cette personne ne verra plus les projets de l'équipe. Elle reste dans ${organization}.`,
		accessKept:
			"Elle garde les accès qu'on lui a donnés sur des services. Pour les enlever, passe par la page de chaque service.",
		submit: "Retirer de l'équipe",
		refused:
			"Cette personne est maintenant seule responsable de l'équipe. Nomme d'abord quelqu'un d'autre.",
		done: (person: string, team: string) =>
			`${person} n'est plus dans ${team}.`,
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
