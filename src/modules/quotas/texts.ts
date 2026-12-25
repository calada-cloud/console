import type { ServiceKind } from '#/modules/services/domain/service-kind'
import {
	formatQuantity,
	isPlural,
	type ResourceKind,
} from '#/shared/domain/resources'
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
		consumer: (service: string, quantity: string) => `${service} ${quantity}`,
		contact: "L'équipe infra peut augmenter ce quota.",
	},
	adjust: (team: string) => `Régler l'équipe ${team}`,
	editor: {
		title: 'Quota',
		hint: "Ce que l'équipe peut utiliser en tout.",
		units: {
			memory: 'Go',
			cpu: 'cœurs',
			storage: 'Go',
		} satisfies Record<ResourceKind, string>,
		decrease: 'Réduire',
		increase: 'Augmenter',
		usage: (
			kind: ResourceKind,
			used: number,
			left: number,
			formattedLeft: string,
		) =>
			`${formatQuantity(kind, used)} ${isPlural(kind, used) ? 'utilisés' : 'utilisé'}, ${formattedLeft} ${isPlural(kind, left) ? 'libres' : 'libre'}`,
		problems: {
			'not-a-number': () => 'Écris un nombre entier.',
			'below-usage': (lowest: string) =>
				`Au moins ${lowest} : c'est déjà utilisé.`,
			'beyond-capacity': (_lowest: string, highest: string) =>
				`Au plus ${highest} : la plateforme n'a rien d'autre à distribuer.`,
		} satisfies Record<
			LimitProblem | 'not-a-number',
			(lowest: string, highest: string) => string
		>,
		submit: 'Enregistrer le quota',
		pending: 'Enregistrement…',
		done: 'Le quota a changé.',
		refused:
			"Le quota n'a pas changé. L'utilisation ou la capacité a bougé entre-temps.",
		unchanged: "Le quota n'a pas changé. Réessaie.",
	},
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
		contact: "L'équipe infra peut changer cette règle.",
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
	quotaOf: (team: string) => `Quota de ${team}`,
} as const
