import { describe, expect, it } from 'vitest'
import { NotFound } from '#/shared/domain/errors'
import {
	type OrganizationId,
	organizationId,
} from '#/shared/domain/identifiers'
import { OrganizationNameTaken } from '../domain/organization'
import type { OrganizationsPort } from '../domain/organizations.port'
import { AlreadyMember, candidatesFor } from '../domain/people'

export function describeOrganizationsPort(
	adapter: string,
	createFixture: () => {
		readonly port: OrganizationsPort
		/** With members, and people of the platform who are not. */
		readonly organization: OrganizationId
	},
): void {
	describe(`OrganizationsPort: ${adapter}`, () => {
		it('gives an organization with its members, once each', async () => {
			const { port, organization } = createFixture()

			const { id, members } = await port.get(organization)

			expect(id).toBe(organization)
			expect(members.length).toBeGreaterThan(0)
			expect(new Set(members.map((member) => member.id)).size).toBe(
				members.length,
			)
		})

		it('refuses an unknown organization', async () => {
			const { port } = createFixture()
			const unknown = organizationId('unknown')
			const request = { person: 'unknown', role: 'member' } as const

			await expect(port.get(unknown)).rejects.toThrow(NotFound)
			await expect(port.addMember(unknown, request)).rejects.toThrow(NotFound)
			await expect(port.setRole(unknown, request)).rejects.toThrow(NotFound)
		})

		it('creates an empty organization, once by name', async () => {
			const { port } = createFixture()

			const created = await port.create('  Fabrique Été ')

			expect(created).toMatchObject({ name: 'Fabrique Été', members: [] })
			expect(await port.get(created.id)).toEqual(created)
			await expect(port.create('fabrique ete')).rejects.toThrow(
				OrganizationNameTaken,
			)
		})

		it('adds a person of the platform, once', async () => {
			const { port, organization } = createFixture()
			const { members } = await port.get(organization)
			const [person] = candidatesFor(members, await port.people())
			if (!person) throw new Error('Someone must be out of the organization')
			const request = { person: person.id, role: 'owner' } as const

			const changed = await port.addMember(organization, request)

			expect(changed.members).toHaveLength(members.length + 1)
			expect(changed.members).toContainEqual({ ...person, role: 'owner' })
			expect(await port.get(organization)).toEqual(changed)
			await expect(port.addMember(organization, request)).rejects.toThrow(
				AlreadyMember,
			)
			await expect(
				port.addMember(organization, { ...request, person: 'unknown' }),
			).rejects.toThrow(NotFound)
		})

		it('changes the role of a member', async () => {
			const { port, organization } = createFixture()
			const { members } = await port.get(organization)
			const member = members.find(({ role }) => role === 'member')
			if (!member) throw new Error('The organization needs a plain member')

			await port.setRole(organization, { person: member.id, role: 'owner' })

			const { members: changed } = await port.get(organization)
			expect(changed).toHaveLength(members.length)
			expect(changed).toContainEqual({ ...member, role: 'owner' })
			await expect(
				port.setRole(organization, { person: 'unknown', role: 'owner' }),
			).rejects.toThrow(NotFound)
		})
	})
}
