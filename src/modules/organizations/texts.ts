import { ofName } from '#/shared/domain/text'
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
		actions: 'Actions',
		rightsOf: {
			owner: 'Créer des équipes, régler leurs quotas, inviter des membres',
			member: 'Voir sans modifier',
		} satisfies Record<OrganizationRole, string>,
		roleOf: (person: string) => `Rôle ${ofName(person)}`,
		roleChanged: (person: string, role: string) =>
			`Rôle ${ofName(person)} : ${role}.`,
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
		submit: "Créer l'organisation",
		pending: 'Création…',
		failed: "Rien n'a été créé. Réessaie.",
	},
	name: {
		label: "Nom de l'organisation",
		taken: 'Une organisation porte déjà ce nom.',
	},
	rename: {
		open: 'Renommer',
		title: (organization: string) => `Renommer ${organization}`,
		description:
			"L'adresse de la page ne change pas : les liens déjà partagés restent bons.",
		submit: 'Renommer',
		pending: 'Changement…',
		failed: "Le nom n'a pas changé. Réessaie.",
		done: (name: string) => `L'organisation s'appelle maintenant ${name}.`,
	},
	remove: {
		open: 'Retirer',
		label: (person: string) => `Retirer ${person}`,
		title: (person: string) => `Retirer ${person} ?`,
		description:
			"Cette personne ne verra plus l'organisation, ses projets et leurs services. Ses accès directs aux services sont retirés aussi.",
		leaves: (teams: string, count: number) =>
			`Elle quitte aussi ${count > 1 ? 'les équipes' : "l'équipe"} ${teams}.`,
		leadsAlone: (teams: number) =>
			`Impossible pour l'instant : cette personne est seule responsable ${teams > 1 ? `de ${teams} équipes` : "d'une équipe"}.`,
		addOwnerFirst: "Nomme d'abord un autre responsable dans :",
		submit: "Retirer de l'organisation",
		pending: 'Retrait…',
		refused:
			"Cette personne est maintenant seule responsable d'une équipe. Nomme d'abord un autre responsable.",
		failed: "Personne n'a été retiré. Réessaie.",
		done: (person: string) => `${person} n'est plus membre.`,
	},
	deletion: {
		notEmpty: (organization: string, teams: number) =>
			`Seule une organisation sans équipe peut être supprimée. ${organization} a ${counted(teams, 'équipe', 'équipes')}.`,
		final: 'Une organisation supprimée ne peut pas être récupérée.',
		title: (organization: string) => `Supprimer ${organization} ?`,
		consequence: (members: number) =>
			[
				'Tu ne pourras pas la récupérer.',
				...(members === 0
					? []
					: [
							members === 1
								? 'Son membre ne la verra plus.'
								: `Ses ${members} membres ne la verront plus.`,
						]),
				'Son quota redevient disponible pour les autres organisations.',
			].join(' '),
		submit: "Supprimer l'organisation",
		pending: 'Suppression…',
		refused:
			"Une équipe vient d'y être créée. L'organisation n'a pas été supprimée.",
		failed: "L'organisation n'a pas été supprimée. Réessaie.",
	},
} as const
