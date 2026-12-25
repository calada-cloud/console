import type { AccessGranted, ServiceChanged } from './domain/audit-entry'

const roles = {
	read: "l'accès en lecture à",
	write: "l'accès en écriture à",
	admin: "l'accès administrateur à",
} as const satisfies Record<AccessGranted['role'], string>

const changes = {
	'db.create': 'a créé la base',
	'storage.create': 'a créé le stockage',
	'app.create': "a créé l'application",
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
	serviceChanged: ({ actor, action, service }: ServiceChanged) =>
		`${actor} ${changes[action]} ${service}`,
} as const
