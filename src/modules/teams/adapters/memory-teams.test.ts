import { afterEach, describe, expect, it, vi } from 'vitest'
import { createMemoryPorts } from '#/app/container'
import { createInstantSandbox } from '#/app/testing/instant-sandbox'
import { NotFound } from '#/shared/domain/errors'
import {
	organizationId,
	projectId,
	serviceName,
	teamId,
} from '#/shared/domain/identifiers'
import { noResources, parseResources } from '#/shared/domain/resources'
import { TeamNotEmpty } from '../domain/team'
import { describeTeamsPort } from './teams-port.contract'

describeTeamsPort('memory', () => ({
	port: createMemoryPorts(createInstantSandbox()).teams,
	team: teamId('produit-web'),
}))

describe('new member in memory', () => {
	it('opens the projects of the team, and is written down', async () => {
		const sandbox = createInstantSandbox()
		sandbox.signInAs('lea.martin')
		const { teams, session, audit } = createMemoryPorts(sandbox)
		const names = async () =>
			(await session.current()).projects.map(({ name }) => name)
		expect(await names()).toEqual(['Boutique'])

		await teams.addMember(teamId('interne'), {
			person: 'lea.martin',
			role: 'developer',
		})

		expect(await names()).toEqual(['Boutique', 'Intranet'])
		expect((await audit.latest())[0]).toMatchObject({
			action: 'member.set',
			team: 'Interne',
			member: 'Léa Martin',
			role: 'developer',
		})
	})

	it('writes down that someone from outside joins the organization too', async () => {
		const { teams, audit } = createMemoryPorts(createInstantSandbox())

		await teams.addMember(teamId('recherche'), {
			person: 'lea.martin',
			role: 'viewer',
		})

		expect((await audit.latest()).slice(0, 2)).toMatchObject([
			{ action: 'member.set', team: 'Recherche', member: 'Léa Martin' },
			{
				action: 'organization_member.set',
				organization: { name: 'Exemple Labo' },
				member: 'Léa Martin',
				role: 'member',
			},
		])
	})
})

describe('team creation in memory', () => {
	it('opens the project, the quota and the journal of the team', async () => {
		const { teams, session, services, quotas, audit } = createMemoryPorts(
			createInstantSandbox(),
		)

		const created = await teams.create({
			name: 'Atelier',
			organization: organizationId('exemple-labo'),
			project: 'Plans',
			owner: 'marc.lefort',
		})

		const { projects } = await session.current()
		const project = projects.find(({ name }) => name === 'Plans')
		if (!project) throw new Error('The project is not in the session')
		expect(project.organization.name).toBe('Exemple Labo')
		expect(await services.list(project.id)).toEqual([])
		// The organization has 4 cores left.
		expect((await quotas.get(created.id)).limit).toEqual(
			parseResources({ memory: '16Gi', cpu: '4', storage: '200Gi' }),
		)
		expect((await audit.latest())[0]).toMatchObject({
			actor: { name: 'Samira Benali' },
			action: 'team.create',
			team: 'Atelier',
			organization: { name: 'Exemple Labo' },
		})
	})

	it('starts without quota in an organization that has none', async () => {
		const { organizations, teams, quotas } = createMemoryPorts(
			createInstantSandbox(),
		)
		const { id: organization } = await organizations.create('Fabrique')

		const { id } = await teams.create({
			name: 'Atelier',
			organization,
			project: 'Plans',
			owner: 'marc.lefort',
		})

		expect((await quotas.get(id)).limit).toEqual(noResources)
		expect((await organizations.get(organization)).members).toEqual([
			{ id: 'marc.lefort', name: 'Marc Lefort', role: 'member' },
		])
	})
})

describe('project creation in memory', () => {
	it('opens the project to the team, and says it in the journal', async () => {
		const { teams, session, services, audit } = createMemoryPorts(
			createInstantSandbox(),
		)

		const { id } = await teams.createProject(teamId('interne'), ' Vitrine ')

		expect((await session.current()).projects).toContainEqual(
			expect.objectContaining({ id, name: 'Vitrine' }),
		)
		expect(await services.list(id)).toEqual([])
		expect((await audit.latest())[0]).toMatchObject({
			action: 'other',
			contractAction: 'project.create',
			resource: 'Vitrine',
			team: 'Interne',
		})
	})
})

describe('team deletion in memory', () => {
	it('gives the quota back, and keeps the members and the ids', async () => {
		const { organizations, teams, quotas, session, services, audit } =
			createMemoryPorts(createInstantSandbox())
		const labo = organizationId('exemple-labo')
		const request = {
			name: 'Atelier',
			organization: labo,
			project: 'Plans',
			owner: 'marc.lefort',
		}
		const before = await quotas.ofOrganization(labo)
		const created = await teams.create(request)

		await teams.delete(created.id)

		expect(await quotas.ofOrganization(labo)).toEqual(before)
		expect((await organizations.get(labo)).members).toContainEqual({
			id: 'marc.lefort',
			name: 'Marc Lefort',
			role: 'member',
		})
		expect(
			(await session.current()).projects.some(({ id }) => id === 'plans'),
		).toBe(false)
		await expect(services.list(projectId('plans'))).rejects.toThrow(NotFound)
		expect((await audit.latest())[0]).toMatchObject({
			action: 'team.delete',
			team: 'Atelier',
		})
		expect(await teams.create(request)).toMatchObject({
			id: 'atelier-2',
			projects: [{ id: 'plans-2', name: 'Plans' }],
		})
	})
})

describe('team with a deleted service in memory', () => {
	afterEach(() => {
		vi.useRealTimers()
	})

	it('is kept until the data is erased', async () => {
		vi.useFakeTimers({ toFake: ['Date'] })
		const { teams, services } = createMemoryPorts(createInstantSandbox())
		const { id, projects } = await teams.create({
			name: 'Atelier',
			organization: organizationId('exemple'),
			project: 'Plans',
			owner: 'marc.lefort',
		})
		const [project] = projects
		if (!project) throw new Error('The team needs a project')
		const name = serviceName('essai-db')
		await services.create(project.id, {
			kind: 'db',
			name,
			resources: parseResources({ memory: '1Gi', cpu: '1', storage: '1Gi' }),
			settings: {},
		})
		await services.delete(project.id, name)

		await expect(teams.delete(id)).rejects.toThrow(TeamNotEmpty)

		vi.setSystemTime(Date.now() + 8 * 24 * 60 * 60_000)
		await teams.delete(id)
		await expect(teams.get(id)).rejects.toThrow(NotFound)
	})
})

describe('team role in memory', () => {
	it('is written down', async () => {
		const { teams, audit } = createMemoryPorts(createInstantSandbox())

		await teams.setRole(teamId('donnees'), {
			person: 'nadia.cherif',
			role: 'viewer',
		})

		expect((await audit.latest())[0]).toMatchObject({
			action: 'member.set',
			team: 'Données',
			member: 'Nadia Cherif',
			role: 'viewer',
			previousRole: 'developer',
		})
	})
})

describe('member leaving a team in memory', () => {
	it('closes the projects, and keeps the organization and the accesses', async () => {
		const sandbox = createInstantSandbox()
		const { teams, organizations, services, session, audit } =
			createMemoryPorts(sandbox)
		const boutique = projectId('boutique')
		const base = serviceName('boutique-db')
		const lea = {
			kind: 'member',
			id: 'lea.martin',
			name: 'Léa Martin',
		} as const
		await services.grantAccess(boutique, base, {
			beneficiary: lea,
			role: 'read',
		})
		const { access } = await services.get(boutique, base)

		await teams.removeMember(teamId('produit-web'), lea.id)

		const { members } = await organizations.get(organizationId('exemple'))
		expect(members.some(({ id }) => id === lea.id)).toBe(true)
		expect((await services.get(boutique, base)).access).toEqual(access)
		expect((await audit.latest())[0]).toMatchObject({
			action: 'member.remove',
			team: 'Produit web',
			member: 'Léa Martin',
		})
		sandbox.signInAs(lea.id)
		expect((await session.current()).projects).toEqual([])
	})
})
