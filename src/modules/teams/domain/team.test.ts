import { expect, it } from 'vitest'
import { organizationId, projectId, teamId } from '#/shared/domain/identifiers'
import { type Team, teamOfProject } from './team'

const teamWith = (id: string): Team => ({
	id: teamId(id),
	name: id,
	organization: { id: organizationId('north'), name: 'North' },
	projects: [{ id: projectId(`${id}-app`), name: id }],
	members: [],
})

it('finds the team of a project', () => {
	const web = teamWith('web')
	const data = teamWith('data')

	expect(teamOfProject([web, data], projectId('data-app'))).toBe(data)
	expect(teamOfProject([web], projectId('data-app'))).toBeUndefined()
})
