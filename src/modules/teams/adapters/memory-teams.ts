import type { MemoryAudit } from '#/modules/audit/adapters/memory-audit'
import type { MemoryQuotas } from '#/modules/quotas/adapters/memory-quotas'
import type { MemorySandbox } from '#/modules/sandbox/adapters/memory-sandbox'
import type { MemoryServiceStore } from '#/modules/services/adapters/memory-service-store'
import { NotFound } from '#/shared/domain/errors'
import {
	organizationId,
	projectId,
	slugOf,
	teamId,
} from '#/shared/domain/identifiers'
import {
	type CreateTeam,
	type NamedField,
	TeamNameTaken,
} from '../domain/create-team'
import { organizationsOf, peopleOf, type Team } from '../domain/team'
import type { TeamsPort } from '../domain/teams.port'
import type { MemoryDirectory } from './memory-directory'

interface Options {
	readonly sandbox: Pick<MemorySandbox, 'respond'>
	readonly directory: MemoryDirectory
	readonly quotas: Pick<MemoryQuotas, 'open'>
	readonly store: Pick<MemoryServiceStore, 'addProject'>
	readonly audit: Pick<MemoryAudit, 'recordTeam'>
}

export function createMemoryTeams({
	sandbox,
	directory,
	quotas,
	store,
	audit,
}: Options): TeamsPort {
	const newTeam = (request: CreateTeam): Team => {
		const teams = directory.teams()
		const organizations = organizationsOf(teams)
		const freeId = (
			field: NamedField,
			name: string,
			taken: readonly { readonly id: string }[],
		): string => {
			const slug = slugOf(name) ?? ''
			if (taken.some(({ id }) => id === slug)) throw new TeamNameTaken(field)
			return slug
		}
		const organizationOf = (requested: CreateTeam['organization']) => {
			if (typeof requested !== 'string')
				return {
					id: organizationId(
						freeId('organization', requested.name, organizations),
					),
					name: requested.name.trim(),
				}
			const existing = organizations.find(({ id }) => id === requested)
			if (!existing) throw new NotFound()
			return existing
		}
		const owner = peopleOf(teams).find(({ id }) => id === request.owner)
		if (!owner) throw new NotFound()

		return {
			organization: organizationOf(request.organization),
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
			members: [{ ...owner, title: 'Responsable', role: 'owner' }],
		}
	}

	return {
		list: (signal) =>
			sandbox.respond('teams.list', () => directory.teams(), signal),
		get: (team, signal) =>
			sandbox.respond('teams.get', () => directory.team(team), signal),
		create: (request) =>
			sandbox.respond('teams.create', () => {
				const team = newTeam(request)
				directory.add(team)
				for (const { id } of team.projects) store.addProject(id)
				quotas.open(team.id)
				audit.recordTeam({ action: 'team.create', team: team.name })
				return team
			}),
	}
}
