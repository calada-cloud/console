import { expect, it } from 'vitest'
import { displayNameProblem } from './display-name'

it.each([
	['Équipe Été 2027', undefined],
	['  ', 'missing'],
	['!!!', 'invalid'],
	['a'.repeat(64), 'invalid'],
])('checks the name "%s"', (name, problem) => {
	expect(displayNameProblem(name)).toBe(problem)
})
