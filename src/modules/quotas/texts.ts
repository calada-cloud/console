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
	remaining: (quantity: string, plural: boolean) =>
		`${quantity} ${plural ? 'restants' : 'restant'}`,
	used: (quantity: string, plural: boolean, limit: string) =>
		`${quantity} ${plural ? 'utilisés' : 'utilisé'} sur ${limit}`,
	freeMemory: (quantity: string, plural: boolean) =>
		`${quantity} de mémoire ${plural ? 'libres' : 'libre'}`,
	quotaOf: (team: string) => `Quota de ${team}`,
} as const
