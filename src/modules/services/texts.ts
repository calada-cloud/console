import type { ServiceKind } from './domain/service-kind'

const kinds = {
	db: {
		name: 'Base de données',
		page: 'Bases de données',
		empty: 'Aucune base de données dans ce projet.',
	},
	storage: {
		name: 'Stockage de fichiers',
		page: 'Stockage',
		empty: 'Aucun stockage dans ce projet.',
	},
	app: {
		name: 'Application',
		page: 'Applications',
		empty: 'Aucune application dans ce projet.',
	},
} as const satisfies Record<ServiceKind, object>

export const texts = {
	kinds,
	create: 'Créer un service',
	allServices: 'Services',
	section: {
		title: 'Services',
		hint: 'Ce qui tourne dans ce projet.',
	},
	loading: 'Chargement des services',
	failed: 'Les services ne sont pas arrivés.',
	projectOf: (team: string) => `Un projet de l'équipe ${team}.`,
	summary: (count: number, watched: number) => {
		if (count === 0) return 'Aucun service.'
		const total = count > 1 ? `${count} services` : '1 service'
		return watched > 0 ? `${total}, ${watched} à surveiller.` : `${total}.`
	},
	emptyProject:
		'Ce projet est vide. Crée une base de données, un stockage ou une application.',
	emptyKind: (kind: ServiceKind) =>
		`${kinds[kind].empty} Commence par « Créer un service ».`,
	online: 'En ligne',
	starting: 'Démarre',
	failedState: 'En panne',
	unknown: 'État inconnu',
	diskAlert: (share: string) => `Disque à ${share}`,
	refused: (reason: string) => `Dernière demande refusée : ${reason}`,
	memory: (quantity: string) => `${quantity} de mémoire`,
	backedUp: (moment: string) => `Sauvegardée ${moment}`,
	notBackedUp: 'Non sauvegardée',
	backupUnconfirmed: 'Sauvegarde non confirmée',
	files: (count: number, formatted: string) =>
		count > 1 ? `${formatted} fichiers` : `${formatted} fichier`,
	privateApp: 'Privée au projet',
} as const
