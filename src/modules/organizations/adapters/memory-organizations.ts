import type { MemoryAudit } from '#/modules/audit/adapters/memory-audit'
import type { MemorySandbox } from '#/modules/sandbox/adapters/memory-sandbox'
import type { MemoryServiceStore } from '#/modules/services/adapters/memory-service-store'
import type { MemoryDirectory } from '#/modules/teams/adapters/memory-directory'
import { isIn, isLedOnlyBy } from '#/modules/teams/domain/team'
import { NotFound } from '#/shared/domain/errors'
import {
	type OrganizationId,
	organizationId,
	slugOf,
} from '#/shared/domain/identifiers'
import {
	LastTeamOwner,
	type OrganizationDetails,
	OrganizationNameTaken,
	OrganizationNotEmpty,
} from '../domain/organization'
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
		| 'renameOrganization'
		| 'removeOrganization'
		| 'setOrganizationMember'
		| 'removeOrganizationMember'
		| 'teams'
	>
	readonly store: Pick<MemoryServiceStore, 'removeAccess'>
	readonly audit: Pick<MemoryAudit, 'record'>
}

export function createMemoryOrganizations({
	sandbox,
	directory,
	store,
	audit,
}: Options): OrganizationsPort {
	/** An id is never given twice: the journal of a deleted organization keeps it. */
	const usedIds = new Set(directory.organizations().map(({ id }) => id))
	const newId = (name: string) => {
		const slug = slugOf(name) ?? ''
		let id = organizationId(slug)
		for (let next = 2; usedIds.has(id); next += 1)
			id = organizationId(`${slug}-${next}`)
		usedIds.add(id)
		return id
	}
	const requireFreeName = (name: string, renamed?: OrganizationId) => {
		if (
			directory
				.organizations()
				.some(
					(other) =>
						other.id !== renamed && slugOf(other.name) === slugOf(name),
				)
		)
			throw new OrganizationNameTaken()
	}
	const memberOf = ({ members }: OrganizationDetails, person: string) => {
		const member = members.find(({ id }) => id === person)
		if (!member) throw new NotFound()
		return member
	}
	const teamsOf = (id: OrganizationId) =>
		directory.teams().filter(({ organization }) => organization.id === id)

	return {
		get: (id, signal) =>
			sandbox.respond(
				'organizations.get',
				() => directory.organization(id),
				signal,
			),
		create: (name) =>
			sandbox.respond('organizations.create', () => {
				requireFreeName(name)
				const organization = directory.addOrganization({
					id: newId(name),
					name: name.trim(),
				})
				audit.record(
					{ organization },
					{ action: 'organization.create', outcome: 'allowed' },
				)
				return organization
			}),
		rename: (id, name) =>
			sandbox.respond('organizations.rename', () => {
				const previous = directory.organization(id)
				requireFreeName(name, id)
				const organization = directory.renameOrganization(id, name.trim())
				audit.record(
					{ organization },
					{
						action: 'organization.rename',
						outcome: 'allowed',
						previousName: previous.name,
					},
				)
				return organization
			}),
		delete: (id) =>
			sandbox.respond('organizations.delete', () => {
				const organization = directory.organization(id)
				if (teamsOf(id).length > 0) throw new OrganizationNotEmpty()
				directory.removeOrganization(id)
				audit.record(
					{ organization },
					{ action: 'organization.delete', outcome: 'allowed' },
				)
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
				const member = memberOf(organization, person)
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
		removeMember: (id, person) =>
			sandbox.respond('organizations.removeMember', () => {
				const organization = directory.organization(id)
				const member = memberOf(organization, person)
				const teams = teamsOf(id)
				if (teams.some((team) => isLedOnlyBy(team, member)))
					throw new LastTeamOwner()
				for (const project of teams.flatMap(({ projects }) => projects))
					store.removeAccess(project.id, member.id)
				audit.record(
					{ organization },
					{
						action: 'organization.leave',
						outcome: 'allowed',
						member: member.name,
						teams: teams
							.filter((team) => isIn(team, member))
							.map(({ name }) => name),
					},
				)
				return directory.removeOrganizationMember(id, member)
			}),
		people: (signal) =>
			sandbox.respond('organizations.people', () => directory.people(), signal),
	}
}
