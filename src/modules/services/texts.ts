import type { ResourceKind } from '#/shared/domain/resources'
import { ofName } from '#/shared/domain/text'
import type { AccessRole, AccessState, Beneficiary } from './domain/access'
import type { Obstacle } from './domain/connection'
import type { NameTaken } from './domain/create-service'
import type { ServiceKind } from './domain/service-kind'

const kinds = {
	db: {
		name: 'Base de données',
		page: 'Bases de données',
		empty: 'Aucune base de données dans ce projet.',
		delete: 'Supprimer la base',
		deleted: 'Une base supprimée',
		since: 'Supprimée',
	},
	storage: {
		name: 'Stockage de fichiers',
		page: 'Stockage',
		empty: 'Aucun stockage dans ce projet.',
		delete: 'Supprimer le stockage',
		deleted: 'Un stockage supprimé',
		since: 'Supprimé',
	},
	app: {
		name: 'Application',
		page: 'Applications',
		empty: 'Aucune application dans ce projet.',
		delete: "Supprimer l'application",
		deleted: 'Une application supprimée',
		since: 'Supprimée',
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
	emptyProject: (canCreate: boolean) =>
		canCreate
			? 'Ce projet est vide. Crée une base de données, un stockage ou une application.'
			: 'Ce projet est vide.',
	emptyKind: (kind: ServiceKind, canCreate: boolean) =>
		canCreate
			? `${kinds[kind].empty} Commence par « Créer un service ».`
			: kinds[kind].empty,
	readOnly: (team: string) =>
		`Tu as le rôle « Lecture » dans l'équipe ${team} : tu vois les services sans pouvoir les modifier.`,
	online: 'En ligne',
	starting: 'Démarre',
	failedState: 'En panne',
	unknown: 'État inconnu',
	diskAlert: (share: string) => `Disque à ${share}`,
	refused: (reason: string) => `Dernière demande refusée : ${reason}`,
	refusals: {
		version_not_available: "Cette version n'est pas disponible.",
		upgrade_not_available: "Le changement de version n'est pas disponible.",
		restore_not_available: "La restauration n'est pas disponible.",
		name_taken: 'Ce nom est déjà pris.',
	} as Readonly<Record<string, string>>,
	refusedByPlatform: "La plateforme n'a pas accepté la demande.",
	unknownAuthor: 'une personne inconnue',
	memory: (quantity: string) => `${quantity} de mémoire`,
	backedUp: (moment: string) => `Sauvegardée ${moment}`,
	notBackedUp: 'Non sauvegardée',
	backupUnconfirmed: 'Sauvegarde non confirmée',
	files: (count: number, formatted: string) =>
		count > 1 ? `${formatted} fichiers` : `${formatted} fichier`,
	privateApp: 'Privée au projet',
	details: {
		loading: 'Chargement du service',
		database: (version: string | undefined, author: string) =>
			`Base PostgreSQL${version ? ` ${version}` : ''}, créée par ${author}.`,
		storage: (files: string, author: string) =>
			`Stockage de ${files}, créé par ${author}.`,
		publicApp: 'Application publique sur',
		privateApp: 'Application privée au projet',
		appAuthor: (author: string) => `créée par ${author}.`,
		notBackedUp: 'Non sauvegardée.',
		lastBackup: (moment: string) =>
			`La dernière sauvegarde confirmée date du ${moment}.`,
		noBackup: "Aucune sauvegarde de cette base n'est confirmée.",
	},
	usage: {
		title: 'Utilisation',
		hint: 'En ce moment.',
		resources: {
			memory: 'Mémoire',
			cpu: 'Processeur',
			storage: 'Disque',
		} satisfies Record<ResourceKind, string>,
		reserved: (quantity: string, plural: boolean) =>
			`sur ${quantity} ${plural ? 'réservés' : 'réservé'}`,
		unmeasured: 'Pas encore mesuré',
	},
	access: {
		title: 'Accès',
		hint: 'Chacun avec son identité, sans mot de passe partagé.',
		beneficiary: 'Qui',
		role: 'Droit',
		lastUsed: 'Dernier accès',
		never: 'Jamais',
		actions: 'Actions',
		empty: "Personne n'a encore accès à ce service.",
		kinds: {
			application: 'application',
			member: 'membre',
		} satisfies Record<Beneficiary['kind'], string>,
		roles: {
			read: 'Lire',
			write: 'Lire et écrire',
			admin: 'Administrer',
		} satisfies Record<AccessRole, string>,
		states: {
			confirmed: 'La plateforme confirme ces accès.',
			inactive: "Ces accès n'ont pas d'effet pour l'instant.",
			unconfirmed: "La plateforme n'a pas encore confirmé ces accès.",
		} satisfies Record<AccessState, string>,
	},
	connect: {
		title: 'Te connecter depuis ton poste',
		copy: 'Copier',
		copied: 'Copié',
		copyFailed: 'Copie impossible',
		requirements:
			'Il te faut psql 18 et son paquet libpq-oauth. psql te donne une adresse et un code, à valider dans ton navigateur.',
		obstacles: {
			'old-version':
				'Tu ne peux pas ouvrir cette base depuis ton poste : il faut PostgreSQL 18.',
			'no-access':
				'Pour ouvrir cette base depuis ton poste, il te faut un accès à ton nom.',
			'access-not-in-force':
				"Tu ne peux pas encore ouvrir cette base depuis ton poste : la plateforme n'a pas confirmé ton accès.",
			'no-address':
				"Tu ne peux pas ouvrir cette base depuis ton poste : la plateforme ne donne pas d'adresse pour s'y connecter.",
		} satisfies Record<Obstacle, string>,
	},
	grant: {
		open: 'Donner un accès',
		title: (service: string) => `Donner un accès à ${service}`,
		description: "La personne ou l'application utilisera sa propre identité.",
		loading: 'Chargement des membres',
		failed: 'Les membres ne sont pas arrivés.',
		beneficiary: 'À qui',
		placeholder: 'Choisis une application ou un membre',
		applications: 'Applications du projet',
		members: (team: string) => `Membres ${ofName(team)}`,
		beneficiaryMissing: "Choisis à qui donner l'accès.",
		nobodyLeft:
			"Toutes les applications du projet et tous les membres de l'équipe ont déjà un accès.",
		submit: "Donner l'accès",
		pending: 'Envoi…',
		done: (name: string) => `La demande d'accès pour ${name} est envoyée.`,
		unchanged: "L'accès n'a pas été donné.",
	},
	revoke: {
		open: 'Retirer',
		label: (name: string) => `Retirer l'accès ${ofName(name)}`,
		title: (name: string) => `Retirer l'accès ${ofName(name)} ?`,
		description: (name: string, service: string) =>
			`${name} ne pourra plus utiliser ${service}. Tu pourras lui redonner un accès.`,
		submit: "Retirer l'accès",
		pending: 'Retrait…',
		done: (name: string) => `${name} n'a plus d'accès.`,
		unchanged: "L'accès n'a pas été retiré.",
	},
	resize: {
		open: 'Changer de taille',
		title: (service: string) => `Changer la taille ${ofName(service)}`,
		current: (size: string) => `Taille actuelle : ${size}.`,
		diskOnlyGrows: 'Le disque peut grandir, jamais rétrécir.',
		largest: "Il n'y a pas de taille plus grande.",
		submit: 'Changer la taille',
		pending: 'Changement…',
		done: 'La taille a changé.',
		unchanged: "La taille n'a pas changé.",
	},
	restore: {
		title: 'Restaurer',
		hint: (nights: number) =>
			nights > 1
				? `Reviens à l'une des ${nights} nuits sauvegardées.`
				: 'Reviens à la nuit sauvegardée.',
		empty:
			"Aucune sauvegarde confirmée pour l'instant. Tu pourras restaurer ici après la première.",
		night: 'Nuit à restaurer',
		effect: (moment: string) =>
			`La sauvegarde du ${moment} sera restaurée dans une nouvelle base.`,
		untouched: (source: string) => `${source} reste intacte.`,
		open: 'Restaurer une copie',
		dialogTitle: (source: string) => `Restaurer une copie ${ofName(source)}`,
		name: 'Nom de la copie',
		nameHint:
			"Personne n'aura accès à la copie : tu donneras les accès ensuite.",
		submit: 'Restaurer la copie',
		pending: 'Restauration…',
		started: (name: string) => `${name} démarre.`,
		openCopy: 'Voir la copie',
	},
	deletion: {
		title: (service: string) => `Supprimer ${service} ?`,
		recoverable: (deleted: string, days: number) =>
			`${deleted} reste récupérable pendant ${days} jours, et compte dans le quota jusque-là.`,
		final: (deleted: string) => `${deleted} ne peut pas être récupérée.`,
		loseAccess: (names: string, plural: boolean) =>
			`${names} ${plural ? 'perdront leur accès' : 'perdra son accès'}.`,
		confirm: (service: string) => `Pour confirmer, tape ${service}`,
		pending: 'Suppression…',
		unchanged: "Le service n'a pas été supprimé.",
	},
	deleted: {
		title: 'Services supprimés',
		hint: 'Ils comptent dans le quota tant que leurs données existent.',
		loading: 'Chargement des services supprimés',
		failed: 'Les services supprimés ne sont pas arrivés.',
		since: (kind: ServiceKind, at: string, until: string | undefined) =>
			until
				? `${kinds[kind].since} le ${at}, récupérable jusqu'au ${until}.`
				: `${kinds[kind].since} le ${at}. Aucune date d'effacement n'est confirmée.`,
	},
	recovery: {
		open: 'Récupérer',
		label: (service: string) => `Récupérer ${service}`,
		title: (service: string) => `Récupérer ${service} ?`,
		description:
			"Le service revient avec ses données et sa taille. Personne n'y aura accès : tu redonneras les accès ensuite.",
		pending: 'Récupération…',
		unchanged: "Le service n'a pas été récupéré.",
		gone: "Ce service n'est plus dans les services supprimés. Il a déjà été récupéré, ou ses données ont été effacées.",
	},
	quotaBlocked: 'Quota insuffisant',
	maximumBlocked: 'Limite dépassée',
	errors: {
		nameMissing: 'Donne un nom au service.',
		nameInvalid:
			'Utilise des minuscules sans accent, des chiffres et des tirets, 63 caractères au plus. Commence et finis par une lettre ou un chiffre.',
		nameTaken: {
			service: 'Ce nom est déjà pris dans ce projet.',
			'deleted-service':
				'Un service supprimé garde ce nom tant que ses données existent.',
		} satisfies Record<NameTaken['by'], string>,
		notCreated: "Le service n'a pas été créé.",
		quotaExceeded: "Le quota de l'équipe a changé et ne suffit plus.",
		maximumExceeded: "La demande dépasse la limite fixée pour l'équipe.",
		forbidden: "Tu n'as pas le droit de changer les services de ce projet.",
		retry: 'Réessaie.',
	},
} as const
