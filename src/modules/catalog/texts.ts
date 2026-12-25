import type { Category, SizeId, UnavailableEntry } from './domain/catalog'

export const texts = {
	catalog: {
		title: 'De quoi as-tu besoin ?',
		description: "Choisis un service. Tu règles sa taille à l'étape suivante.",
		loading: 'Chargement du catalogue',
		failed: "Le catalogue n'est pas arrivé.",
		available: 'Disponibles maintenant',
		all: 'Tous les services',
		results: 'Résultats',
		resultCount: (count: number) =>
			count > 1 ? `${count} services trouvés` : `${count} service trouvé`,
		empty:
			"Aucun service ne correspond. Essaie un autre mot, ou demande à l'équipe infra de l'ajouter.",
	},
	search: {
		label: 'Rechercher un service',
		placeholder: 'Un besoin ou un nom : cache, postgres, envoyer des messages',
		clear: 'Effacer',
	},
	category: 'Catégorie',
	allCategories: 'Tous',
	categories: {
		data: 'Données',
		storage: 'Stockage',
		applications: 'Applications',
		messaging: 'Messagerie',
		ai: 'IA',
		security: 'Sécurité',
	} satisfies Record<Category, string>,
	unavailable: {
		soon: 'Bientôt',
		'on-request': 'Sur demande',
	} satisfies Record<UnavailableEntry['availability'], string>,
	configure: {
		back: 'Tous les services',
		loading: 'Chargement du service',
		description: (summary: string) =>
			`${summary}. Tu pourras l'agrandir ensuite.`,
		settings: 'Réglages',
		name: 'Nom',
		size: 'Taille',
		sizes: {
			small: 'Petite',
			medium: 'Moyenne',
			large: 'Grande',
		} satisfies Record<SizeId, string>,
		compute: (cpu: string, memory: string) => `${cpu}, ${memory}`,
		disk: (quantity: string) => `${quantity} de disque`,
		example: (value: string) => `Exemple : ${value}`,
		dailyAt: (hour: string, hint: string) =>
			`${hour.charAt(0).toUpperCase()}${hour.slice(1)}, ${hint}`,
		create: 'Créer le service',
		creating: 'Création…',
		blocked: 'Quota insuffisant',
		started: (name: string) => `${name} démarre.`,
		soonOnline: "Il sera bientôt en ligne sur l'accueil du projet.",
		openProject: 'Voir le projet',
	},
	errors: {
		nameMissing: 'Donne un nom au service.',
		nameInvalid:
			'Utilise des minuscules sans accent, des chiffres et des tirets, 63 caractères au plus. Commence et finis par une lettre ou un chiffre.',
		nameTaken: 'Ce nom est déjà pris dans ce projet.',
		required: (label: string) => `Remplis le champ « ${label} ».`,
		quotaExceeded:
			"Le service n'a pas été créé : le quota de l'équipe a changé et ne suffit plus.",
		forbidden: "Tu n'as pas le droit de créer un service dans ce projet.",
		failed: "Le service n'a pas été créé. Réessaie.",
	},
} as const
