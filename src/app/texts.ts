export const texts = {
	productName: 'Calada',
	retry: 'Réessayer',
	home: "Revenir à l'accueil",
	errors: {
		forbidden: {
			title: 'Accès refusé',
			description: "Cette page est réservée à l'équipe infra.",
		},
		'not-found': {
			title: 'Page introuvable',
			description: "Cette page n'existe pas, ou tu n'y as pas accès.",
		},
		unavailable: {
			title: 'La console ne répond pas',
			description: 'Les données ne sont pas arrivées. Réessaie.',
		},
		unknown: {
			title: 'Une erreur est survenue',
			description: "La page n'a pas pu s'afficher. Réessaie.",
		},
	},
} as const
