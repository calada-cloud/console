import { describe, expect, it } from 'vitest'
import { createMemoryPorts } from '#/app/container'
import { createInstantSandbox } from '#/app/testing/instant-sandbox'
import { teamId } from '#/shared/domain/identifiers'
import { parseResources } from '#/shared/domain/resources'
import { describeTeamsPort } from './teams-port.contract'

describeTeamsPort('memory', () => ({
	port: createMemoryPorts(createInstantSandbox()).teams,
	team: teamId('produit-web'),
}))

describe('team creation in memory', () => {
	it('opens the project, the quota and the journal of the team', async () => {
		const { teams, session, services, quotas, audit } = createMemoryPorts(
			createInstantSandbox(),
		)

		const created = await teams.create({
			name: 'Atelier',
			organization: { name: 'Fabrique' },
			project: 'Plans',
			owner: 'marc.lefort',
		})

		const { projects } = await session.current()
		const project = projects.find(({ name }) => name === 'Plans')
		if (!project) throw new Error('The project is not in the session')
		expect(project.organization.name).toBe('Fabrique')
		expect(await services.list(project.id)).toEqual([])
		expect((await quotas.get(created.id)).limit).toEqual(
			parseResources({ memory: '16Gi', cpu: '8', storage: '200Gi' }),
		)
		expect((await audit.latest())[0]).toMatchObject({
			actor: 'Samira Benali',
			action: 'team.create',
			team: 'Atelier',
		})
	})
})
