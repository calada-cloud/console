import { slugOf } from './identifiers'

export type DisplayNameProblem = 'missing' | 'invalid'

export function displayNameProblem(
	name: string,
): DisplayNameProblem | undefined {
	if (name.trim() === '') return 'missing'
	return slugOf(name) ? undefined : 'invalid'
}
