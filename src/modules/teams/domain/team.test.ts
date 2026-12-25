import { describe, expect, it } from 'vitest'
import { organizationId, projectId, teamId } from '#/shared/domain/identifiers'
import { candidatesFor } from './add-member'
import { displayNameProblem } from './create-team'
import {
	type Member,
	organizationsOf,
	peopleOf,
	type Team,
	teamOfProject,
} from './team'

const north = { id: organizationId('north'), name: 'North' }

const member = (id: string, name: string): Member => ({
	id,
	name,
	title: 'Responsable',
	role: 'owner',
})

const teamWith = (id: string, members: readonly Member[]): Team => ({
	id: teamId(id),
	name: id,
	organization: north,
	projects: [{ id: projectId(`${id}-app`), name: id }],
	members,
})

const web = teamWith('web', [member('zoe', 'Zoé'), member('eric', 'Éric')])
const data = teamWith('data', [member('zoe', 'Zoé'), member('ada', 'Ada')])

describe('teams', () => {
	it('lists each person and each organization once', () => {
		expect(peopleOf([web, data]).map(({ name }) => name)).toEqual([
			'Ada',
			'Éric',
			'Zoé',
		])
		expect(organizationsOf([web, data])).toEqual([north])
	})

	it('proposes the people who are not in the team yet', () => {
		expect(candidatesFor(web, [web, data]).map(({ name }) => name)).toEqual([
			'Ada',
		])
	})

	it('finds the team of a project', () => {
		expect(teamOfProject([web, data], projectId('data-app'))).toBe(data)
		expect(teamOfProject([web], projectId('data-app'))).toBeUndefined()
	})

	it.each([
		['Équipe Été 2027', undefined],
		['  ', 'missing'],
		['!!!', 'invalid'],
		['a'.repeat(64), 'invalid'],
	])('checks the name "%s"', (name, problem) => {
		expect(displayNameProblem(name)).toBe(problem)
	})
})
