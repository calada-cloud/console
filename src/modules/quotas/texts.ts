import type { ServiceKind } from '#/modules/services/domain/service-kind'
import {
	formatAmount,
	formatQuantity,
	isPlural,
	type ResourceKind,
} from '#/shared/domain/resources'
import { ofName } from '#/shared/domain/text'
import type { LimitProblem } from './domain/quota'
import type { Maximum, Rule, ServiceRuleMode } from './domain/rules'

const resourceNames = {
	memory: 'mémoire',
	cpu: 'processeur',
	storage: 'disque',
} as const satisfies Record<ResourceKind, string>

const oneOf = {
	db: 'par base',
	storage: 'par espace',
	app: 'par application',
} as const satisfies Record<ServiceKind, string>

const maximumOf = (kind: ServiceKind, { resource, amount }: Maximum) =>
	`${formatQuantity(resource, amount)}${resource === 'memory' ? ' de mémoire' : ''} au maximum ${oneOf[kind]}`

const taken = (kind: ResourceKind, amount: number, one: string, many: string) =>
	`${formatQuantity(kind, amount)} ${isPlural(kind, amount) ? many : one}`

/** What changes between the limit of a team and the limit of an organization. */
export interface LimitWording {
	/** `left` is free. */
	readonly usage: (kind: ResourceKind, used: number, left: number) => string
	readonly problems: Readonly<Record<LimitProblem, (bound: string) => string>>
}

const team = {
	hint: "Ce que l'équipe peut utiliser en tout, pris sur le quota de l'organisation.",
	usage: (kind: ResourceKind, used: number, left: number) =>
		`${taken(kind, used, 'utilisé', 'utilisés')}, ${formatAmount(kind, left)} ${isPlural(kind, left) ? 'libres' : 'libre'}`,
	problems: {
		'below-usage': (lowest: string) =>
			`Au moins ${lowest} : c'est déjà utilisé.`,
		'beyond-free': (highest: string) =>
			`Au plus ${highest} : l'organisation n'a rien d'autre à distribuer.`,
	},
} as const satisfies LimitWording & { readonly hint: string }

const organization = {
	hint: 'Ce que ses équipes se répartissent.',
	usage: (kind: ResourceKind, used: number, left: number) =>
		`${taken(kind, used, 'réparti', 'répartis')}, ${formatAmount(kind, left)} à répartir`,
	problems: {
		'below-usage': (lowest: string) =>
			`Au moins ${lowest} : c'est déjà réparti entre les équipes.`,
		'beyond-free': (highest: string) =>
			`Au plus ${highest} : la plateforme n'a rien d'autre à distribuer.`,
	},
	left: (kind: ResourceKind, left: number) =>
		`${formatQuantity(kind, left)} à répartir`,
	shared: (kind: ResourceKind, used: number, limit: number) =>
		`${taken(kind, used, 'réparti', 'répartis')} sur ${formatAmount(kind, limit)}`,
	nothing: "L'équipe infra n'a pas encore donné de quota à cette organisation.",
	nothingForInfra:
		'Donne un quota à cette organisation : sans lui, ses équipes ne peuvent rien créer.',
	contact: "L'équipe infra peut changer ce quota.",
} as const satisfies LimitWording & Record<string, unknown>

export const texts = {
	section: {
		title: 'Quota',
		hint: "Ce que l'équipe peut encore créer.",
	},
	loading: 'Chargement du quota',
	failed: "Le quota n'est pas arrivé.",
	resources: {
		memory: 'Mémoire',
		cpu: 'Processeur',
		storage: 'Disque',
	},
	effect: {
		title: 'Effet sur le quota',
		willRemain: (quantity: string, resource: ResourceKind) =>
			`Il te restera ${quantity} de ${resourceNames[resource]}`,
		remains: (quantity: string, resource: ResourceKind) =>
			`Il te reste ${quantity} de ${resourceNames[resource]}`,
		missing: (quantity: string, resource: ResourceKind) =>
			`Il manque ${quantity} de ${resourceNames[resource]}`,
		total: (quantity: string, limit: string) => `${quantity} sur ${limit}`,
		legend: 'Gris : déjà utilisé. Couleur : ce service.',
		largest: 'Ce qui prend la place',
		consumer: (service: string, quantity: string, deleted: boolean) =>
			`${service} ${quantity}${deleted ? ' (supprimé, données gardées)' : ''}`,
		contact:
			"Un responsable de l'organisation ou l'équipe infra peut augmenter ce quota.",
	},
	adjust: (team: string) => `Régler l'équipe ${team}`,
	editor: {
		title: 'Quota',
		units: {
			memory: 'Go',
			cpu: 'cœurs',
			storage: 'Go',
		} satisfies Record<ResourceKind, string>,
		decrease: 'Réduire',
		increase: 'Augmenter',
		notANumber: 'Écris un nombre entier.',
		submit: 'Enregistrer le quota',
		pending: 'Enregistrement…',
		done: 'Le quota a changé.',
		refused:
			"Le quota n'a pas changé. Ce qui est pris ou disponible a bougé entre-temps.",
		unchanged: "Le quota n'a pas changé. Réessaie.",
	},
	team,
	organization,
	rules: {
		title: 'Règles',
		hint: 'Ce que chacun peut créer seul.',
		loading: 'Chargement des règles',
		failed: 'Les règles ne sont pas arrivées.',
		subjects: {
			db: 'Bases de données',
			storage: 'Stockage de fichiers',
			app: 'Applications',
			gpu: 'GPU',
		} satisfies Record<Rule['subject'], string>,
		label: (subject: string) => `Règle : ${subject}`,
		modes: {
			free: 'Libre',
			limited: 'Limité',
		} satisfies Record<ServiceRuleMode, string>,
		free: 'Libre dans le quota',
		maximum: maximumOf,
		onRequest:
			"Sur demande, pour une durée fixée. L'équipe infra accepte ou refuse.",
		later: 'Plus tard',
		unchanged: "La règle n'a pas changé. Réessaie.",
		overMaximum: (kind: ServiceKind, maximum: Maximum) =>
			`Limite de l'équipe : ${maximumOf(kind, maximum)}.`,
		contact:
			"Un responsable de l'organisation ou l'équipe infra peut changer cette règle.",
		whoChanges:
			"Un responsable de l'organisation ou l'équipe infra peut changer ces règles.",
		summary: (limits: number) => {
			if (limits === 0) return "L'équipe est libre dans son quota."
			return `L'équipe est libre dans son quota, avec ${limits > 1 ? `${limits} limites` : '1 limite'}.`
		},
	},
	remaining: (quantity: string, plural: boolean) =>
		`${quantity} ${plural ? 'restants' : 'restant'}`,
	used: (quantity: string, plural: boolean, limit: string) =>
		`${quantity} ${plural ? 'utilisés' : 'utilisé'} sur ${limit}`,
	freeMemory: (quantity: string, plural: boolean) =>
		`${quantity} de mémoire ${plural ? 'libres' : 'libre'}`,
	quotaOf: (team: string) => `Quota ${ofName(team)}`,
} as const
