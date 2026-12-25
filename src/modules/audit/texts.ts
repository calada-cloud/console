import type { Maximum } from '#/modules/quotas/domain/rules'
import type { AccessRole } from '#/modules/services/domain/access'
import type { ServiceKind } from '#/modules/services/domain/service-kind'
import type { ServiceName } from '#/shared/domain/identifiers'
import { formatQuantity } from '#/shared/domain/resources'
import type { ServiceChanged, TeamChanged } from './domain/audit-entry'

const granted = {
	read: "l'accès en lecture à",
	write: "l'accès en écriture à",
	admin: "l'accès administrateur à",
} as const satisfies Record<AccessRole, string>

const refused = {
	read: 'la lecture de',
	write: "l'écriture dans",
	admin: "l'administration de",
} as const satisfies Record<AccessRole, string>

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

const teamChanges = {
	'team.create': "a créé l'équipe",
	'quota.update': "a changé le quota de l'équipe",
	'rules.update': "a changé les règles de l'équipe",
} as const satisfies Record<TeamChanged['action'], string>

const oneOf = {
	db: 'par base',
	storage: 'par espace',
	app: 'par application',
} as const satisfies Record<ServiceKind, string>

export const texts = {
	section: {
		title: 'Activité',
		hint: 'Les derniers changements.',
	},
	loading: "Chargement de l'activité",
	failed: "L'activité n'est pas arrivée.",
	empty: "Rien pour l'instant. Les changements du projet apparaîtront ici.",
	accessGranted: (role: AccessRole, service: ServiceName) =>
		`a obtenu ${granted[role]} ${service}`,
	accessRevoked: (service: ServiceName) => `n'a plus accès à ${service}`,
	accessRefused: (role: AccessRole, service: ServiceName) =>
		`s'est vu refuser ${refused[role]} ${service}`,
	maximumExceeded: (kind: ServiceKind, { resource, amount }: Maximum) =>
		`a dépassé la limite de ${formatQuantity(resource, amount)} ${oneOf[kind]}`,
	serviceChanged: (action: ServiceChanged['action'], service: ServiceName) =>
		`${changes[action]} ${service}`,
	teamChanged: (action: TeamChanged['action'], team: string) =>
		`${teamChanges[action]} ${team}`,
	memberAdded: (team: string) => `a rejoint l'équipe ${team}`,
	latest: {
		title: 'Activité',
		openJournal: 'Tout le journal',
		empty: "Rien pour l'instant.",
	},
} as const
