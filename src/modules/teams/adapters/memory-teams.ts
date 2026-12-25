import type { MemoryAudit } from '#/modules/audit/adapters/memory-audit'
import { AlreadyMember } from '#/modules/organizations/domain/people'
import type { MemoryQuotas } from '#/modules/quotas/adapters/memory-quotas'
import type { MemorySandbox } from '#/modules/sandbox/adapters/memory-sandbox'
import type { MemoryServiceStore } from '#/modules/services/adapters/memory-service-store'
import { projectId, slugOf, teamId } from '#/shared/domain/identifiers'
import {
	type CreateTeam,
	type NamedField,
	TeamNameTaken,
} from '../domain/create-team'
import type { MemberRole, Team } from '../domain/team'
import type { TeamsPort } from '../domain/teams.port'
import type { MemoryDirectory } from './memory-directory'

interface Options {
	readonly sandbox: Pick<MemorySandbox, 'respond'>
	readonly directory: MemoryDirectory
	readonly quotas: Pick<MemoryQuotas, 'open'>
	readonly store: Pick<MemoryServiceStore, 'addProject'>
	readonly audit: Pick<MemoryAudit, 'record'>
}

/** They say nothing about the person, unlike « Développeuse » or « Développeur ». */
const titles = {
	owner: 'Responsable',
	developer: 'Développement',
	viewer: 'Lecture',
} as const satisfies Record<MemberRole, string>

export function createMemoryTeams({
	sandbox,
	directory,
	quotas,
	store,
	audit,
}: Options): TeamsPort {
	const newTeam = (request: CreateTeam): Team => {
		const teams = directory.teams()
		const freeId = (
			field: NamedField,
			name: string,
			taken: readonly { readonly id: string }[],
		): string => {
			const slug = slugOf(name) ?? ''
			if (taken.some(({ id }) => id === slug)) throw new TeamNameTaken(field)
			return slug
		}
		const { id, name } = directory.organization(request.organization)

		return {
			organization: { id, name },
			id: teamId(freeId('team', request.name, teams)),
			name: request.name.trim(),
			projects: [
				{
					id: projectId(
						freeId(
							'project',
							request.project,
							teams.flatMap(({ projects }) => projects),
						),
					),
					name: request.project.trim(),
				},
			],
			members: [
				{
					...directory.person(request.owner),
					title: titles.owner,
					role: 'owner',
				},
			],
		}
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
				directory.add(team)
				for (const { id } of team.projects) store.addProject(id)
				quotas.open(team.id)
				audit.record(team, {
					action: 'team.create',
					outcome: 'allowed',
					team: team.name,
				})
				return team
			}),
		addMember: (id, { person: personId, role }) =>
			sandbox.respond('teams.addMember', () => {
				const team = directory.team(id)
				if (team.members.some((member) => member.id === personId))
					throw new AlreadyMember()
				const person = directory.person(personId)
				audit.record(team, {
					action: 'member.add',
					outcome: 'allowed',
					team: team.name,
					member: person.name,
				})
				return directory.addMember(id, { ...person, title: titles[role], role })
			}),
	}
}
