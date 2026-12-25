import type { MemoryAudit } from '#/modules/audit/adapters/memory-audit'
import type { MemorySandbox } from '#/modules/sandbox/adapters/memory-sandbox'
import type { MemoryDirectory } from '#/modules/teams/adapters/memory-directory'
import { NotFound } from '#/shared/domain/errors'
import { organizationId, slugOf } from '#/shared/domain/identifiers'
import { OrganizationNameTaken } from '../domain/organization'
import type { OrganizationsPort } from '../domain/organizations.port'
import { AlreadyMember } from '../domain/people'

interface Options {
	readonly sandbox: Pick<MemorySandbox, 'respond'>
	readonly directory: Pick<
		MemoryDirectory,
		| 'people'
		| 'person'
		| 'organizations'
		| 'organization'
		| 'addOrganization'
		| 'setOrganizationMember'
	>
	readonly audit: Pick<MemoryAudit, 'record'>
}

export function createMemoryOrganizations({
	sandbox,
	directory,
	audit,
}: Options): OrganizationsPort {
	return {
		get: (id, signal) =>
			sandbox.respond(
				'organizations.get',
				() => directory.organization(id),
				signal,
			),
		create: (name) =>
			sandbox.respond('organizations.create', () => {
				const id = organizationId(slugOf(name) ?? '')
				if (directory.organizations().some((other) => other.id === id))
					throw new OrganizationNameTaken()
				const organization = directory.addOrganization({
					id,
					name: name.trim(),
				})
				audit.record(
					{ organization },
					{ action: 'organization.create', outcome: 'allowed' },
				)
				return organization
			}),
		addMember: (id, { person: personId, role }) =>
			sandbox.respond('organizations.addMember', () => {
				const organization = directory.organization(id)
				if (organization.members.some((member) => member.id === personId))
					throw new AlreadyMember()
				const person = directory.person(personId)
				audit.record(
					{ organization },
					{
						action: 'organization.member',
						outcome: 'allowed',
						member: person.name,
						role,
					},
				)
				return directory.setOrganizationMember(id, { ...person, role })
			}),
		setRole: (id, { person, role }) =>
			sandbox.respond('organizations.setRole', () => {
				const organization = directory.organization(id)
				const member = organization.members.find((other) => other.id === person)
				if (!member) throw new NotFound()
				audit.record(
					{ organization },
					{
						action: 'organization.role',
						outcome: 'allowed',
						member: member.name,
						role,
					},
				)
				return directory.setOrganizationMember(id, { ...member, role })
			}),
		people: (signal) =>
			sandbox.respond('organizations.people', () => directory.people(), signal),
	}
}
