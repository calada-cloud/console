import type { OrganizationRole } from '#/modules/organizations/domain/organization'
import type { Maximum } from '#/modules/quotas/domain/rules'
import type { AccessRole } from '#/modules/services/domain/access'
import type { ServiceKind } from '#/modules/services/domain/service-kind'
import type { MemberRole } from '#/modules/teams/domain/team'
import { texts as teamTexts } from '#/modules/teams/texts'
import type { ServiceName } from '#/shared/domain/identifiers'
import { formatQuantity } from '#/shared/domain/resources'
import { ofName } from '#/shared/domain/text'
import type {
	Actor,
	BackedUp,
	DataUsed,
	MaximumExceeded,
	OrganizationChanged,
	Origin,
	OtherEvent,
	Outcome,
	ServiceChanged,
	Severity,
	TeamChanged,
} from './domain/audit-entry'
import { categoryWords, severityWords } from './domain/audit-query'
import type { FacetField } from './domain/audit-search'
import type { Period } from './domain/period'

type ServiceAction = (ServiceChanged | DataUsed | BackedUp)['action']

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
	'db.recover': 'a récupéré la base',
	'storage.recover': 'a récupéré le stockage',
	'app.recover': "a récupéré l'application",
	'db.restore': 'a restauré une sauvegarde dans la base',
	'app.deploy': 'a mis en ligne une nouvelle version de',
	'app.restart': "a redémarré l'application",
	'db.connect': "s'est connecté à",
	'storage.read': 'a lu des fichiers de',
	'storage.write': 'a écrit des fichiers dans',
	'system.backup': 'a sauvegardé',
} as const satisfies Record<ServiceAction, string>

const teamChanges = {
	'team.create': "a créé l'équipe",
	'team.delete': "a supprimé l'équipe",
	'quota.update': "a changé le quota de l'équipe",
	'rule.update': "a changé les règles de l'équipe",
} as const satisfies Record<TeamChanged['action'], string>

const organizationChanges = {
	'organization.create': "a créé l'organisation",
	'organization_quota.update': "a changé le quota de l'organisation",
	'organization.delete': "a supprimé l'organisation",
} as const satisfies Record<OrganizationChanged['action'], string>

const oneOf = {
	db: 'par base',
	storage: 'par espace',
	app: 'par application',
} as const satisfies Record<ServiceKind, string>

const count = new Intl.NumberFormat('fr-FR')

const entryCount = (total: number) =>
	`${count.format(total)} ${total > 1 ? 'entrées' : 'entrée'}`

const right = {
	read: 'Lecture',
	write: 'Écriture',
	admin: 'Administration',
} as const satisfies Record<AccessRole, string>

const refusedAsk = (action: MaximumExceeded['action']) =>
	action.endsWith('.create') ? 'Création refusée' : 'Changement refusé'

const otherActions = {
	allowed: "a fait l'action",
	refused: "s'est vu refuser l'action",
	failed: "n'a pas pu faire l'action",
} as const satisfies Record<Outcome, string>

const otherSummaries = {
	allowed: (action: string) => `Action ${action}`,
	refused: (action: string) => `Action ${action} refusée`,
	failed: (action: string) => `Action ${action} échouée`,
} as const satisfies Record<Outcome, (action: string) => string>

const severityNames = {
	info: 'Info',
	attention: 'Attention',
	error: 'Erreur',
} as const satisfies Record<Severity, string>

const facetNames: Readonly<
	Partial<Record<FacetField, Record<string, string>>>
> = {
	severity: {
		[severityWords.info]: severityNames.info,
		[severityWords.attention]: severityNames.attention,
		[severityWords.error]: severityNames.error,
	},
	category: {
		[categoryWords.administration]: 'Administration',
		[categoryWords.data]: 'Accès aux données',
		[categoryWords.system]: 'Système',
	},
}

const journal = {
	title: 'Journal',
	ofOrganization: (name: string) => `Organisation ${name}`,
	live: 'En direct',
	liveLost: "Le suivi en direct s'est coupé.",
	export: 'Exporter',
	exporting: 'Export en cours',
	exportFailed: "L'export n'a pas abouti. Réessaie.",
	fileName: (day: string) => `journal-${day}.json`,
	query: {
		label: 'Requête',
		placeholder: 'equipe:"Produit web" action:db.connect',
		clear: 'Effacer',
	},
	period: 'Période',
	periods: {
		'1h': '1 h',
		'6h': '6 h',
		'24h': '24 h',
		'7d': '7 jours',
	} satisfies Record<Period, string>,
	summary: {
		loading: 'Chargement des comptages',
		failed: 'Les comptages ne sont pas arrivés.',
	},
	total: entryCount,
	count: (value: number) => count.format(value),
	severities: severityNames,
	timeline: (total: number, attention: number, error: number) =>
		`${entryCount(total)}, ${count.format(attention)} en attention, ${count.format(error)} en erreur`,
	timelinePart: (from: string, total: number) =>
		`${from}, ${entryCount(total)}`,
	filters: {
		title: 'Filtres',
		toggle: (active: number) =>
			active > 0 ? `Filtres (${active})` : 'Filtres',
		loading: 'Chargement des filtres',
		failed: 'Les filtres ne sont pas arrivés.',
		fields: {
			severity: 'Gravité',
			category: 'Type',
			organization: 'Organisation',
			team: 'Équipe',
			actor: 'Acteur',
			resource: 'Ressource',
		} satisfies Record<FacetField, string>,
		value: (field: FacetField, value: string) =>
			facetNames[field]?.[value] ?? value,
	},
	entries: {
		loading: 'Chargement des entrées',
		failed: 'Les entrées ne sont pas arrivées.',
		empty:
			'Aucune entrée sur cette période. Élargis la période ou efface la requête.',
		missing: (id: string) => `L'entrée ${id} n'est pas dans ces résultats.`,
		shown: (shown: number, total: number) =>
			`${count.format(shown)} sur ${count.format(total)}`,
		more: 'Charger la suite',
		moreFailed: "La suite n'est pas arrivée.",
	},
	columns: {
		severity: 'Gravité',
		details: 'Détail',
		at: 'Heure',
		actor: 'Acteur',
		summary: 'Résumé',
		action: 'Action',
		resource: 'Ressource',
	},
	open: (summary: string, actor: string) => `${summary}, ${actor}`,
	detail: {
		filter: (value: string) => `Filtrer sur ${value}`,
		unfilter: (value: string) => `Ne plus filtrer sur ${value}`,
		copy: 'Copier le JSON',
		copied: 'Copié',
		copyFailed: 'Copie impossible',
		json: 'Entrée en JSON',
		outcome: 'Résultat',
		category: 'Type',
		organization: 'Organisation',
		team: 'Équipe',
		actor: 'Acteur',
		origin: 'Origine',
		id: 'Identifiant',
		outcomes: {
			allowed: 'Autorisé',
			refused: 'Refusé',
			failed: 'Échec',
		} satisfies Record<Outcome, string>,
		actorKind: ({ name, kind }: Actor) =>
			kind
				? `${name}, ${{ person: 'personne', application: 'application', platform: 'système' }[kind]}`
				: name,
		from: ({ address, via }: Origin) =>
			`${address}, via ${{ console: 'console', command: 'commande calada', application: 'application', platform: 'plateforme' }[via]}`,
	},
	summaries: {
		done: {
			'db.create': 'Base créée',
			'storage.create': 'Stockage créé',
			'app.create': 'Application créée',
			'db.resize': 'Taille changée',
			'storage.resize': 'Taille changée',
			'app.resize': 'Taille changée',
			'db.delete': 'Base supprimée',
			'storage.delete': 'Stockage supprimé',
			'app.delete': 'Application supprimée',
			'db.recover': 'Base récupérée',
			'storage.recover': 'Stockage récupéré',
			'app.recover': 'Application récupérée',
			'db.restore': 'Copie restaurée',
			'app.deploy': 'Nouvelle version mise en ligne',
			'app.restart': 'Application redémarrée',
			'db.connect': 'Connexion ouverte',
			'storage.read': 'Lecture de fichiers',
			'storage.write': 'Écriture de fichiers',
			'system.backup': 'Sauvegarde terminée',
			'team.create': 'Équipe créée',
			'team.delete': 'Équipe supprimée',
			'quota.update': 'Quota changé',
			'rule.update': 'Règles changées',
			'organization.create': 'Organisation créée',
			'organization_quota.update': 'Quota changé',
			'organization.delete': 'Organisation supprimée',
		} satisfies Record<
			ServiceAction | TeamChanged['action'] | OrganizationChanged['action'],
			string
		>,
		accessGranted: (role: AccessRole, beneficiary: string) =>
			`${right[role]} accordée à ${beneficiary}`,
		accessRevoked: (beneficiary: string) => `Accès retiré à ${beneficiary}`,
		accessRefused: (role: AccessRole) =>
			`${right[role]} refusée, droit manquant`,
		maximumExceeded: (
			action: MaximumExceeded['action'],
			{ resource, amount }: Maximum,
		) => `${refusedAsk(action)}, ${formatQuantity(resource, amount)} maximum`,
		deployFailed: 'Mise en ligne échouée',
		other: ({ contractAction, outcome, errorCode }: OtherEvent) =>
			`${otherSummaries[outcome](contractAction)}${errorCode ? `, ${errorCode}` : ''}`,
		memberAdded: (member: string) => `Arrivée ${ofName(member)}`,
		memberLeft: (member: string) => `Départ ${ofName(member)}`,
		teamRole: (role: MemberRole, member: string) =>
			`Rôle ${ofName(member)} : ${teamTexts.roles[role]}`,
		renamed: (previous: string, name: string) => `${previous} devient ${name}`,
		roleChanged: (role: OrganizationRole, member: string) =>
			role === 'owner'
				? `${member} devient responsable`
				: `${member} n'est plus responsable`,
	},
} as const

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
	otherAction: ({ contractAction, outcome, errorCode, resource }: OtherEvent) =>
		[
			otherActions[outcome],
			contractAction,
			resource && `sur ${resource}`,
			errorCode && `(${errorCode})`,
		]
			.filter(Boolean)
			.join(' '),
	accessRefused: (role: AccessRole, service: ServiceName) =>
		`s'est vu refuser ${refused[role]} ${service}`,
	maximumExceeded: (kind: ServiceKind, { resource, amount }: Maximum) =>
		`a dépassé la limite de ${formatQuantity(resource, amount)} ${oneOf[kind]}`,
	deployFailed: (service: ServiceName) =>
		`n'a pas réussi à mettre en ligne ${service}`,
	serviceChanged: (action: ServiceAction, service: ServiceName) =>
		`${changes[action]} ${service}`,
	teamChanged: (action: TeamChanged['action'], team: string) =>
		`${teamChanges[action]} ${team}`,
	memberAdded: (team: string) => `a rejoint l'équipe ${team}`,
	memberLeft: (team: string) => `n'est plus membre de l'équipe ${team}`,
	memberRole: (role: MemberRole, team: string) =>
		`a maintenant le rôle « ${teamTexts.roles[role]} » dans l'équipe ${team}`,
	organizationChanged: (
		action: OrganizationChanged['action'],
		organization: string,
	) => `${organizationChanges[action]} ${organization}`,
	organizationJoined: (role: OrganizationRole, organization: string) =>
		`a rejoint l'organisation ${organization}${role === 'owner' ? ' comme responsable' : ''}`,
	organizationRenamed: (previous: string, name: string) =>
		`a renommé l'organisation ${previous} en ${name}`,
	organizationLeft: (organization: string) =>
		`n'est plus membre de l'organisation ${organization}`,
	organizationRole: (role: OrganizationRole, organization: string) =>
		`${role === 'owner' ? 'est maintenant' : "n'est plus"} responsable de l'organisation ${organization}`,
	latest: {
		title: 'Activité',
		openJournal: 'Tout le journal',
		empty: "Rien pour l'instant.",
	},
	journal,
} as const
