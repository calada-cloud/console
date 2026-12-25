export const texts = {
	productName: 'Calada',
	home: "Revenir à l'accueil",
	errors: {
		forbidden: {
			title: 'Accès refusé',
			description: "Tu n'as pas le droit d'ouvrir cette page.",
		},
		'not-found': {
			title: 'Page introuvable',
			description: "Cette page n'existe pas, ou tu n'y as pas accès.",
		},
		'no-organization': {
			title: 'Aucune organisation',
			description:
				"Tu n'es membre d'aucune organisation. Demande à l'équipe infra de t'ajouter.",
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
