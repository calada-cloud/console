import type { ResourceKind } from '#/shared/domain/resources'

const resourceNames = {
	memory: 'mémoire',
	cpu: 'processeur',
	storage: 'disque',
} as const satisfies Record<ResourceKind, string>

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
	remaining: (quantity: string, plural: boolean) =>
		`${quantity} ${plural ? 'restants' : 'restant'}`,
	used: (quantity: string, plural: boolean, limit: string) =>
		`${quantity} ${plural ? 'utilisés' : 'utilisé'} sur ${limit}`,
	freeMemory: (quantity: string, plural: boolean) =>
		`${quantity} de mémoire ${plural ? 'libres' : 'libre'}`,
	quotaOf: (team: string) => `Quota de ${team}`,
} as const
