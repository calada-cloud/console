import type {
	AccessGranted,
	AccessRevoked,
	ServiceChanged,
} from './domain/audit-entry'

const roles = {
	read: "l'accès en lecture à",
	write: "l'accès en écriture à",
	admin: "l'accès administrateur à",
} as const satisfies Record<AccessGranted['role'], string>

const changes = {
	'db.create': 'a créé la base',
	'storage.create': 'a créé le stockage',
	'app.create': "a créé l'application",
	'db.resize': 'a changé la taille de la base',
	'storage.resize': 'a changé la taille du stockage',
	'app.resize': "a changé la taille de l'application",
	'db.delete': 'a supprimé la base',
	'storage.delete': 'a supprimé le stockage',
	'app.delete': "a supprimé l'application",
	'db.restore': 'a restauré une sauvegarde dans la base',
	'app.deploy': 'a mis en ligne une nouvelle version de',
} as const satisfies Record<ServiceChanged['action'], string>

export const texts = {
	section: {
		title: 'Activité',
		hint: 'Les derniers changements.',
	},
	loading: "Chargement de l'activité",
	failed: "L'activité n'est pas arrivée.",
	empty: "Rien pour l'instant. Les changements du projet apparaîtront ici.",
	accessGranted: ({ beneficiary, role, service }: AccessGranted) =>
		`${beneficiary} a obtenu ${roles[role]} ${service}`,
	accessRevoked: ({ beneficiary, service }: AccessRevoked) =>
		`${beneficiary} n'a plus accès à ${service}`,
	serviceChanged: ({ actor, action, service }: ServiceChanged) =>
		`${actor} ${changes[action]} ${service}`,
} as const
