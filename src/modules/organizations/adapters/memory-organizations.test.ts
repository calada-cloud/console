import { describe, expect, it } from 'vitest'
import { createMemoryPorts } from '#/app/container'
import { createInstantSandbox } from '#/app/testing/instant-sandbox'
import { LastTeamOwner } from '#/modules/teams/domain/team'
import { NoOrganization } from '#/shared/domain/errors'
import {
	organizationId,
	projectId,
	serviceName,
	teamId,
} from '#/shared/domain/identifiers'
import { describeOrganizationsPort } from './organizations-port.contract'

describeOrganizationsPort('memory', () => ({
	port: createMemoryPorts(createInstantSandbox()).organizations,
	organization: organizationId('exemple'),
}))

describe('organizations in memory', () => {
	it('opens to its new owner, and is written down', async () => {
		const sandbox = createInstantSandbox()
		const { organizations, session, audit } = createMemoryPorts(sandbox)
		const { id } = await organizations.create('Fabrique')
		await organizations.addMember(id, { person: 'lea.martin', role: 'member' })
		await organizations.setRole(id, { person: 'lea.martin', role: 'owner' })

		expect((await audit.latest()).slice(0, 3)).toMatchObject([
			{
				action: 'organization_member.set',
				member: 'Léa Martin',
				role: 'owner',
				previousRole: 'member',
			},
			{
				action: 'organization_member.set',
				member: 'Léa Martin',
				role: 'member',
			},
			{ action: 'organization.create', organization: { name: 'Fabrique' } },
		])
		sandbox.signInAs('lea.martin')
		expect((await session.current()).organizations).toEqual([
			{ id: 'exemple', name: 'Exemple', manages: false },
			{ id: 'fabrique', name: 'Fabrique', manages: true },
		])
	})

	it('gives its new name to its teams and to the session', async () => {
		const { organizations, teams, session, audit } = createMemoryPorts(
			createInstantSandbox(),
		)
		await organizations.rename(organizationId('exemple'), 'Atelier')

		expect((await teams.get(teamId('interne'))).organization.name).toBe(
			'Atelier',
		)
		const { projects } = await session.current()
		expect(
			projects.find(({ id }) => id === 'boutique')?.organization.name,
		).toBe('Atelier')
		expect((await audit.latest())[0]).toMatchObject({
			action: 'organization.update',
			previousName: 'Exemple',
			organization: { id: 'exemple', name: 'Atelier' },
		})
	})

	it('never gives the id of a deleted organization again', async () => {
		const { organizations, quotas, audit } = createMemoryPorts(
			createInstantSandbox(),
		)
		const { id } = await organizations.create('Fabrique')
		await organizations.delete(id)
		expect((await audit.latest())[0]).toMatchObject({
			action: 'organization.delete',
			organization: { name: 'Fabrique' },
		})
		expect(
			(await quotas.everyOrganization()).map(
				({ organization }) => organization,
			),
		).toEqual(['exemple', 'exemple-labo'])

		const again = await organizations.create('Fabrique')
		expect(again).toMatchObject({ id: 'fabrique-2', name: 'Fabrique' })
	})

	it('takes everything back from the member it removes', async () => {
		const sandbox = createInstantSandbox()
		const { organizations, teams, services, session, audit } =
			createMemoryPorts(sandbox)
		const boutique = projectId('boutique')
		const lea = {
			kind: 'member',
			id: 'lea.martin',
			name: 'Léa Martin',
		} as const
		const base = serviceName('boutique-db')
		await services.grantAccess(boutique, base, {
			beneficiary: lea,
			role: 'read',
		})
		const { access } = await services.get(boutique, base)

		await organizations.removeMember(organizationId('exemple'), 'lea.martin')

		const { members } = await teams.get(teamId('produit-web'))
		expect(members.some(({ id }) => id === 'lea.martin')).toBe(false)
		expect((await services.get(boutique, base)).access).toEqual(
			access.filter(({ beneficiary }) => beneficiary.id !== 'lea.martin'),
		)
		expect((await audit.latest()).slice(0, 3)).toMatchObject([
			{ action: 'organization_member.remove', member: 'Léa Martin' },
			{ action: 'member.remove', member: 'Léa Martin', team: 'Produit web' },
			{ action: 'access.revoke', beneficiary: 'Léa Martin', service: base },
		])
		expect((await audit.recent(boutique))[0]).toMatchObject({
			action: 'access.revoke',
			service: base,
		})
		sandbox.signInAs('lea.martin')
		await expect(session.current()).rejects.toThrow(NoOrganization)
	})

	it('keeps someone in charge of each team', async () => {
		const { organizations, teams } = createMemoryPorts(createInstantSandbox())
		const exemple = organizationId('exemple')
		await expect(
			organizations.removeMember(exemple, 'marc.lefort'),
		).rejects.toThrow(LastTeamOwner)

		await teams.addMember(teamId('donnees'), {
			person: 'karim.haddad',
			role: 'owner',
		})
		const { members } = await organizations.removeMember(exemple, 'marc.lefort')
		expect(members.some(({ id }) => id === 'marc.lefort')).toBe(false)
	})
})
