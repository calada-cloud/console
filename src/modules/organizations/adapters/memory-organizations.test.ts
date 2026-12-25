import { describe, expect, it } from 'vitest'
import { createMemoryPorts } from '#/app/container'
import { createInstantSandbox } from '#/app/testing/instant-sandbox'
import { organizationId } from '#/shared/domain/identifiers'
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
			{ action: 'organization.role', member: 'Léa Martin', role: 'owner' },
			{ action: 'organization.member', member: 'Léa Martin', role: 'member' },
			{ action: 'organization.create', organization: { name: 'Fabrique' } },
		])
		sandbox.signInAs('lea.martin')
		expect((await session.current()).organizations).toEqual([
			{ id: 'exemple', name: 'Exemple', manages: false },
			{ id: 'fabrique', name: 'Fabrique', manages: true },
		])
	})
})
