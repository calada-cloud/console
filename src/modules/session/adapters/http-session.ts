import * as v from 'valibot'
import type { HttpClient } from '#/shared/adapters/http-client'
import { NoOrganization, NotFound } from '#/shared/domain/errors'
import { organizationId, projectId, teamId } from '#/shared/domain/identifiers'
import type { SessionPort } from '../domain/session.port'
import { texts } from '../texts'

const namedSchema = v.object({ id: v.string(), name: v.string() })

const sessionSchema = v.object({ person: namedSchema, infra: v.boolean() })

const projectsSchema = v.object({
	items: v.array(
		v.object({
			...namedSchema.entries,
			team: namedSchema,
			organization: namedSchema,
			role: v.nullable(v.picklist(['owner', 'developer', 'viewer'])),
		}),
	),
})

const organizationsSchema = v.object({
	items: v.array(
		v.object({
			...namedSchema.entries,
			role: v.nullable(v.picklist(['owner', 'member'])),
		}),
	),
})

const openedKey = (person: string) => `calada.session.${person}.project`

export function createHttpSession({
	http,
	storage,
}: {
	http: HttpClient
	storage: Pick<Storage, 'getItem' | 'setItem'>
}): SessionPort {
	const get = <T>(
		path: string,
		schema: v.GenericSchema<unknown, T>,
		signal?: AbortSignal,
	) => http.request({ path, schema, ...(signal && { signal }) })

	return {
		async current(signal) {
			const [{ person, infra }, projectList, organizationList] =
				await Promise.all([
					get('/session', sessionSchema, signal),
					get('/projects', projectsSchema, signal),
					get('/organizations', organizationsSchema, signal),
				])
			const [organization, ...others] = organizationList.items.map(
				({ id, name, role }) => ({
					id: organizationId(id),
					name,
					manages: infra || role === 'owner',
				}),
			)
			if (!organization) throw new NoOrganization()
			const projects = projectList.items.map((project) => ({
				id: projectId(project.id),
				name: project.name,
				organization: {
					id: organizationId(project.organization.id),
					name: project.organization.name,
				},
				team: { id: teamId(project.team.id), name: project.team.name },
				memberRole: project.role ?? undefined,
			}))
			const opened = storage.getItem(openedKey(person.id))
			return {
				user: {
					id: person.id,
					name: person.name,
					title: infra ? texts.infraTeam : '',
				},
				role: infra ? 'infra' : 'developer',
				organizations: [organization, ...others],
				projects,
				currentProject: projects.find(({ id }) => id === opened) ?? projects[0],
			}
		},
		async openProject(project) {
			const [{ person }, { items }] = await Promise.all([
				get('/session', sessionSchema),
				get('/projects', projectsSchema),
			])
			if (!items.some(({ id }) => id === project)) throw new NotFound()
			storage.setItem(openedKey(person.id), project)
		},
	}
}
