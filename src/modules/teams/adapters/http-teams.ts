import * as v from 'valibot'
import { AlreadyMember } from '#/modules/organizations/domain/people'
import { ApiFailure, type HttpClient } from '#/shared/adapters/http-client'
import { NotFound } from '#/shared/domain/errors'
import {
	organizationId,
	projectId,
	type TeamId,
	teamId,
} from '#/shared/domain/identifiers'
import { TeamNameTaken } from '../domain/create-team'
import {
	LastTeamOwner,
	memberRoles,
	type Team,
	TeamNotEmpty,
	type TeamProject,
} from '../domain/team'
import type { TeamsPort } from '../domain/teams.port'

const identifierSchema = v.pipe(
	v.string(),
	v.regex(/^[a-z0-9]([-a-z0-9]{0,61}[a-z0-9])?$/),
)

const projectSchema = v.object({ id: identifierSchema, name: v.string() })

const teamSchema = v.object({
	id: identifierSchema,
	name: v.string(),
	organization: v.object({ id: identifierSchema, name: v.string() }),
	projects: v.array(projectSchema),
	members: v.pipe(
		v.array(
			v.object({
				person: v.object({ id: v.string(), name: v.string() }),
				role: v.picklist(memberRoles),
			}),
		),
		v.minLength(1),
	),
})

const teamsSchema = v.object({ items: v.array(teamSchema) })

const takenSchema = v.object({ takenBy: v.picklist(['team', 'project']) })

function toProject({
	id,
	name,
}: v.InferOutput<typeof projectSchema>): TeamProject {
	return { id: projectId(id), name }
}

function toTeam({
	id,
	name,
	organization,
	projects,
	members,
}: v.InferOutput<typeof teamSchema>): Team {
	return {
		id: teamId(id),
		name,
		organization: {
			id: organizationId(organization.id),
			name: organization.name,
		},
		projects: projects.map(toProject),
		members: members.map(({ person, role }) => ({ ...person, role })),
	}
}

function translated(error: unknown): never {
	if (!(error instanceof ApiFailure)) throw error
	switch (error.code) {
		case 'last_owner':
			throw new LastTeamOwner()
		case 'not_empty':
			throw new TeamNotEmpty()
		case 'name_taken': {
			const details = v.safeParse(takenSchema, error.details)
			if (!details.success) throw error
			throw new TeamNameTaken(details.output.takenBy)
		}
		default:
			throw error
	}
}

const teamPath = (team: TeamId) => `/teams/${team}`

const memberPath = (team: TeamId, person: string) =>
	`${teamPath(team)}/members/${encodeURIComponent(person)}`

export function createHttpTeams({ http }: { http: HttpClient }): TeamsPort {
	const get = <T>(
		path: string,
		schema: v.GenericSchema<unknown, T>,
		signal?: AbortSignal,
	) => http.request({ path, schema, ...(signal && { signal }) })

	const list = async (path: string, signal?: AbortSignal) => {
		const { items } = await get(path, teamsSchema, signal)
		return items.map(toTeam)
	}

	const team = async (id: TeamId, signal?: AbortSignal) =>
		toTeam(await get(teamPath(id), teamSchema, signal))

	const isMember = async (id: TeamId, person: string) => {
		const { members } = await team(id)
		return members.some((member) => member.id === person)
	}

	const changeMember = async (
		method: 'PUT' | 'DELETE',
		id: TeamId,
		person: string,
		body?: unknown,
	) => {
		await http
			.send({ method, path: memberPath(id, person), body })
			.catch(translated)
		return team(id)
	}

	return {
		list: (signal) => list('/teams', signal),
		ofOrganization: (organization, signal) =>
			list(`/organizations/${organization}/teams`, signal),
		get: team,
		async create({ name, organization, project, owner }) {
			const created = await http
				.request({
					method: 'POST',
					path: '/teams',
					body: {
						name,
						organization: { id: organization },
						project: { name: project },
						owner,
					},
					schema: teamSchema,
				})
				.catch(translated)
			return toTeam(created)
		},
		async createProject(id, name) {
			const created = await http
				.request({
					method: 'POST',
					path: '/projects',
					body: { team: id, name },
					schema: projectSchema,
				})
				.catch(translated)
			return toProject(created)
		},
		async addMember(id, { person, role }) {
			if (await isMember(id, person)) throw new AlreadyMember()
			return changeMember('PUT', id, person, { role })
		},
		async setRole(id, { person, role }) {
			if (!(await isMember(id, person))) throw new NotFound()
			return changeMember('PUT', id, person, { role })
		},
		removeMember: (id, person) => changeMember('DELETE', id, person),
		delete: (id) =>
			http.send({ method: 'DELETE', path: teamPath(id) }).catch(translated),
	}
}
