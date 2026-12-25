import type { DisplayNameProblem } from '../domain/display-name'

export const texts = {
	retry: 'Réessayer',
	cancel: 'Annuler',
	close: 'Fermer',
	nameProblems: {
		missing: 'Donne un nom.',
		invalid:
			'Utilise au moins une lettre ou un chiffre, et 63 caractères au plus.',
	} satisfies Record<DisplayNameProblem, string>,
} as const
