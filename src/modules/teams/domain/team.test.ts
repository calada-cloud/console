import { expect, it } from 'vitest'
import { organizationId, projectId, teamId } from '#/shared/domain/identifiers'
import {
	isIn,
	isLedOnlyBy,
	type Member,
	type Team,
	teamOfProject,
} from './team'

const teamWith = (id: string, members: readonly Member[] = []): Team => ({
	id: teamId(id),
	name: id,
	organization: { id: organizationId('north'), name: 'North' },
	projects: [{ id: projectId(`${id}-app`), name: id }],
	members,
})

it('finds the team of a project', () => {
	const web = teamWith('web')
	const data = teamWith('data')

	expect(teamOfProject([web, data], projectId('data-app'))).toBe(data)
	expect(teamOfProject([web], projectId('data-app'))).toBeUndefined()
})

it('knows who leads it alone', () => {
	const ada: Member = { id: 'ada', name: 'Ada', title: '', role: 'owner' }
	const zoe: Member = { ...ada, id: 'zoe', name: 'Zoé' }
	const eric: Member = { ...ada, id: 'eric', name: 'Éric', role: 'viewer' }

	expect(isIn(teamWith('web', [ada]), ada)).toBe(true)
	expect(isIn(teamWith('web', [ada]), eric)).toBe(false)
	expect(isLedOnlyBy(teamWith('web', [ada, eric]), ada)).toBe(true)
	expect(isLedOnlyBy(teamWith('web', [ada, eric]), eric)).toBe(false)
	expect(isLedOnlyBy(teamWith('web', [ada, zoe]), ada)).toBe(false)
})
