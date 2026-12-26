import type { MemoryAudit } from '#/modules/audit/adapters/memory-audit'
import {
	AlreadyMember,
	type Person,
} from '#/modules/organizations/domain/people'
import type { MemoryQuotas } from '#/modules/quotas/adapters/memory-quotas'
import type { MemorySandbox } from '#/modules/sandbox/adapters/memory-sandbox'
import type { MemoryServiceStore } from '#/modules/services/adapters/memory-service-store'
import { NotFound } from '#/shared/domain/errors'
import {
	projectId,
	slugOf,
	teamId,
	unusedSlug,
} from '#/shared/domain/identifiers'
import {
	type CreateTeam,
	type NamedField,
	TeamNameTaken,
} from '../domain/create-team'
import {
	isLedOnlyBy,
	LastTeamOwner,
	type Team,
	TeamNotEmpty,
	type TeamProject,
} from '../domain/team'
import type { TeamsPort } from '../domain/teams.port'
import type { MemoryDirectory } from './memory-directory'

interface Options {
	readonly sandbox: Pick<MemorySandbox, 'respond'>
	readonly directory: MemoryDirectory
	readonly quotas: Pick<MemoryQuotas, 'open'>
	readonly store: Pick<
		MemoryServiceStore,
		'list' | 'deleted' | 'addProject' | 'removeProject'
	>
	readonly audit: Pick<MemoryAudit, 'record' | 'recordIn'>
}

export function createMemoryTeams({
	sandbox,
	directory,
	quotas,
	store,
	audit,
}: Options): TeamsPort {
	const projects = () => directory.teams().flatMap((team) => team.projects)
	/** The journal and the rules of a deleted team keep its ids. */
	const givenIds = {
		team: new Set<string>(directory.teams().map(({ id }) => id)),
		project: new Set<string>(projects().map(({ id }) => id)),
	}
	const newId = (
		field: NamedField,
		name: string,
		named: readonly { readonly name: string }[],
	) => {
		const slug = slugOf(name) ?? ''
		if (named.some((other) => slugOf(other.name) === slug))
			throw new TeamNameTaken(field)
		return unusedSlug(slug, givenIds[field])
	}
	const newProject = (name: string): TeamProject => ({
		id: projectId(newId('project', name, projects())),
		name: name.trim(),
	})
	const openProject = ({ id }: TeamProject) => {
		givenIds.project.add(id)
		store.addProject(id)
	}
	const newTeam = (request: CreateTeam): Team => {
		const { id, name } = directory.organization(request.organization)

		return {
			organization: { id, name },
			id: teamId(newId('team', request.name, directory.teams())),
			name: request.name.trim(),
			projects: [newProject(request.project)],
			members: [
				{
					...directory.person(request.owner),
					role: 'owner',
				},
			],
		}
	}
	/** Who joins a team joins its organization. */
	const recordArrival = ({ organization }: Team, { id, name }: Person) => {
		const { members } = directory.organization(organization.id)
		if (members.some((member) => member.id === id)) return
		audit.record(
			{ organization },
			{
				action: 'organization_member.set',
				outcome: 'allowed',
				member: name,
				role: 'member',
			},
		)
	}

	return {
		list: (signal) =>
			sandbox.respond('teams.list', () => directory.teams(), signal),
		ofOrganization: (organization, signal) =>
			sandbox.respond(
				'teams.ofOrganization',
				() => {
					const { id } = directory.organization(organization)
					return directory.teams().filter((team) => team.organization.id === id)
				},
				signal,
			),
		get: (team, signal) =>
			sandbox.respond('teams.get', () => directory.team(team), signal),
		create: (request) =>
			sandbox.respond('teams.create', () => {
				const team = newTeam(request)
				for (const owner of team.members) recordArrival(team, owner)
				directory.add(team)
				givenIds.team.add(team.id)
				team.projects.forEach(openProject)
				quotas.open(team.id)
				audit.record(team, {
					action: 'team.create',
					outcome: 'allowed',
					team: team.name,
				})
				return team
			}),
		createProject: (id, name) =>
			sandbox.respond('teams.createProject', () => {
				const project = newProject(name)
				directory.addProject(id, project)
				openProject(project)
				audit.recordIn(project.id, {
					action: 'other',
					contractAction: 'project.create',
					outcome: 'allowed',
					resource: project.name,
				})
				return project
			}),
		addMember: (id, { person: personId, role }) =>
			sandbox.respond('teams.addMember', () => {
				const team = directory.team(id)
				if (team.members.some((member) => member.id === personId))
					throw new AlreadyMember()
				const person = directory.person(personId)
				recordArrival(team, person)
				audit.record(team, {
					action: 'member.set',
					outcome: 'allowed',
					team: team.name,
					member: person.name,
					role,
				})
				return directory.addMember(id, { ...person, role })
			}),
		setRole: (id, { person, role }) =>
			sandbox.respond('teams.setRole', () => {
				const team = directory.team(id)
				const member = team.members.find((other) => other.id === person)
				if (!member) throw new NotFound()
				if (role !== 'owner' && isLedOnlyBy(team, member))
					throw new LastTeamOwner()
				audit.record(team, {
					action: 'member.set',
					outcome: 'allowed',
					team: team.name,
					member: member.name,
					role,
					previousRole: member.role,
				})
				return directory.setMember(id, { ...member, role })
			}),
		removeMember: (id, person) =>
			sandbox.respond('teams.removeMember', () => {
				const team = directory.team(id)
				const member = team.members.find((other) => other.id === person)
				if (!member) return team
				if (isLedOnlyBy(team, member)) throw new LastTeamOwner()
				audit.record(team, {
					action: 'member.remove',
					outcome: 'allowed',
					team: team.name,
					member: member.name,
				})
				return directory.removeMember(id, member)
			}),
		delete: (id) =>
			sandbox.respond('teams.delete', () => {
				const team = directory.team(id)
				if (
					team.projects.some(
						({ id }) => store.list(id).length + store.deleted(id).length > 0,
					)
				)
					throw new TeamNotEmpty()
				directory.remove(id)
				for (const project of team.projects) store.removeProject(project.id)
				audit.record(team, {
					action: 'team.delete',
					outcome: 'allowed',
					team: team.name,
				})
			}),
	}
}
