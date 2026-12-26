import * as v from 'valibot'
import { LastTeamOwner } from '#/modules/teams/domain/team'
import { ApiFailure, type HttpClient } from '#/shared/adapters/http-client'
import { NotFound } from '#/shared/domain/errors'
import {
	type OrganizationId,
	organizationId,
} from '#/shared/domain/identifiers'
import {
	type OrganizationDetails,
	OrganizationNameTaken,
	OrganizationNotEmpty,
	organizationRoles,
} from '../domain/organization'
import type { OrganizationsPort } from '../domain/organizations.port'
import { AlreadyMember } from '../domain/people'

const identifierSchema = v.pipe(
	v.string(),
	v.regex(/^[a-z0-9]([-a-z0-9]{0,61}[a-z0-9])?$/),
)

const personSchema = v.object({ id: v.string(), name: v.string() })

const organizationSchema = v.object({
	id: identifierSchema,
	name: v.string(),
	members: v.array(
		v.object({
			person: personSchema,
			role: v.picklist(organizationRoles),
		}),
	),
})

const peopleSchema = v.object({ items: v.array(personSchema) })

function toOrganization({
	id,
	name,
	members,
}: v.InferOutput<typeof organizationSchema>): OrganizationDetails {
	return {
		id: organizationId(id),
		name,
		members: members.map(({ person, role }) => ({ ...person, role })),
	}
}

function translated(error: unknown): never {
	if (!(error instanceof ApiFailure)) throw error
	switch (error.code) {
		case 'last_owner':
			throw new LastTeamOwner()
		case 'not_empty':
			throw new OrganizationNotEmpty()
		case 'name_taken':
			throw new OrganizationNameTaken()
		default:
			throw error
	}
}

const organizationPath = (organization: OrganizationId) =>
	`/organizations/${organization}`

const memberPath = (organization: OrganizationId, person: string) =>
	`${organizationPath(organization)}/members/${encodeURIComponent(person)}`

export function createHttpOrganizations({
	http,
}: {
	http: HttpClient
}): OrganizationsPort {
	const get = <T>(
		path: string,
		schema: v.GenericSchema<unknown, T>,
		signal?: AbortSignal,
	) => http.request({ path, schema, ...(signal && { signal }) })

	const organization = async (id: OrganizationId, signal?: AbortSignal) =>
		toOrganization(await get(organizationPath(id), organizationSchema, signal))

	const named = async (method: 'POST' | 'PATCH', path: string, name: string) =>
		toOrganization(
			await http
				.request({
					method,
					path,
					body: { name: name.trim() },
					schema: organizationSchema,
				})
				.catch(translated),
		)

	const isMember = async (id: OrganizationId, person: string) => {
		const { members } = await organization(id)
		return members.some((member) => member.id === person)
	}

	const changeMember = async (
		method: 'PUT' | 'DELETE',
		id: OrganizationId,
		person: string,
		body?: unknown,
	) => {
		await http
			.send({ method, path: memberPath(id, person), body })
			.catch(translated)
		return organization(id)
	}

	return {
		get: organization,
		create: (name) => named('POST', '/organizations', name),
		rename: (id, name) => named('PATCH', organizationPath(id), name),
		delete: (id) =>
			http
				.send({ method: 'DELETE', path: organizationPath(id) })
				.catch(translated),
		async addMember(id, { person, role }) {
			if (await isMember(id, person)) throw new AlreadyMember()
			return changeMember('PUT', id, person, { role })
		},
		async setRole(id, { person, role }) {
			if (!(await isMember(id, person))) throw new NotFound()
			return changeMember('PUT', id, person, { role })
		},
		async removeMember(id, person) {
			if (!(await isMember(id, person))) throw new NotFound()
			return changeMember('DELETE', id, person)
		},
		async people(signal) {
			const { items } = await get('/people', peopleSchema, signal)
			return items
		},
	}
}
