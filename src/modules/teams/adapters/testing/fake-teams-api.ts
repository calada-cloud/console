import { slugOf } from '#/shared/domain/identifiers'

interface Named {
	readonly id: string
	readonly name: string
}

interface FakeMember {
	readonly person: Named
	readonly role: string
}

export interface FakeTeam extends Named {
	readonly organization: Named
	readonly projects: readonly Named[]
	readonly members: readonly FakeMember[]
}

interface Body {
	readonly name: string
	readonly organization: { readonly id: string }
	readonly project: { readonly name: string }
	readonly owner: string
	readonly role: string
	readonly team: string
}

const organizations: readonly Named[] = [
	{ id: 'exemple', name: 'Exemple' },
	{ id: 'exemple-labo', name: 'Exemple Labo' },
]

const karim = { id: 'karim.haddad@example.org', name: 'Karim Haddad' }
const lea = { id: 'lea.martin@example.org', name: 'Léa Martin' }
const paul = { id: 'paul.girard@example.org', name: 'Paul Girard' }
const julie = { id: 'julie.caron@example.org', name: 'Julie Caron' }
const people = [karim, lea, paul, julie]

export const exampleTeam: FakeTeam = {
	id: 'produit-web',
	name: 'Produit web',
	organization: { id: 'exemple', name: 'Exemple' },
	projects: [{ id: 'boutique', name: 'Boutique' }],
	members: [
		{ person: karim, role: 'owner' },
		{ person: lea, role: 'developer' },
		{ person: paul, role: 'viewer' },
	],
}

const labTeam: FakeTeam = {
	id: 'recherche',
	name: 'Recherche',
	organization: { id: 'exemple-labo', name: 'Exemple Labo' },
	projects: [{ id: 'prototype', name: 'Prototype' }],
	members: [{ person: julie, role: 'owner' }],
}

const projectsWithServices = new Set(['boutique'])

export function createFakeTeamsApi(
	initial: readonly FakeTeam[] = [exampleTeam, labTeam],
): typeof fetch {
	let teams = [...initial]

	const listed = (items: readonly FakeTeam[]) =>
		Response.json({
			items: items.toSorted((a, b) => a.name.localeCompare(b.name)),
		})
	const isTaken = (name: string, others: readonly Named[]) =>
		others.some((other) => other.id === slugOf(name))

	const create = (body: Body) => {
		const organization = organizations.find(
			({ id }) => id === body.organization.id,
		)
		if (!organization) return failure(404, 'not_found')
		const owner = people.find(({ id }) => id === body.owner)
		if (!owner)
			return failure(400, 'invalid_request', {
				fields: [{ path: '/owner', problem: 'Nobody has this identity.' }],
			})
		if (isTaken(body.name, teams))
			return failure(409, 'name_taken', { takenBy: 'team' })
		if (
			isTaken(
				body.project.name,
				teams.flatMap((team) => team.projects),
			)
		)
			return failure(409, 'name_taken', { takenBy: 'project' })
		const created: FakeTeam = {
			id: slugOf(body.name) ?? '',
			name: body.name,
			organization,
			projects: [
				{ id: slugOf(body.project.name) ?? '', name: body.project.name },
			],
			members: [{ person: owner, role: 'owner' }],
		}
		teams = [...teams, created]
		return Response.json(created, { status: 201 })
	}

	const createProject = (body: Body) => {
		const team = teams.find(({ id }) => id === body.team)
		if (!team) return failure(404, 'not_found')
		if (
			isTaken(
				body.name,
				teams.flatMap(({ projects }) => projects),
			)
		)
			return failure(409, 'name_taken', { takenBy: 'project' })
		const project = { id: slugOf(body.name) ?? '', name: body.name }
		teams = teams.map((other) =>
			other === team
				? { ...team, projects: [...team.projects, project] }
				: other,
		)
		return Response.json(
			{
				...project,
				team: { id: team.id, name: team.name },
				organization: team.organization,
				role: 'owner',
			},
			{ status: 201 },
		)
	}

	const remove = (team: FakeTeam) => {
		if (team.projects.some(({ id }) => projectsWithServices.has(id)))
			return failure(409, 'not_empty')
		teams = teams.filter((other) => other !== team)
		return new Response(null, { status: 204 })
	}

	const changeMembers = (team: FakeTeam, members: readonly FakeMember[]) => {
		if (members.every(({ role }) => role !== 'owner'))
			return failure(409, 'last_owner')
		teams = teams.map((other) =>
			other === team ? { ...team, members } : other,
		)
		return new Response(null, { status: 204 })
	}

	const setMember = (team: FakeTeam, id: string, role: string) => {
		const person = people.find((candidate) => candidate.id === id)
		if (!person) return failure(404, 'not_found')
		const member = { person, role }
		return changeMembers(
			team,
			team.members.some((other) => other.person.id === id)
				? team.members.map((other) => (other.person.id === id ? member : other))
				: [...team.members, member],
		)
	}

	return async (input, init) => {
		init?.signal?.throwIfAborted()
		const method = init?.method ?? 'GET'
		const body = JSON.parse(String(init?.body ?? '{}')) as Body
		const [root, id, collection, child] = new URL(String(input)).pathname
			.split('/')
			.slice(3)
			.map(decodeURIComponent)

		if (root === 'organizations' && collection === 'teams')
			return organizations.some((organization) => organization.id === id)
				? listed(teams.filter((team) => team.organization.id === id))
				: failure(404, 'not_found')
		if (root === 'projects' && method === 'POST') return createProject(body)
		if (root !== 'teams') return failure(404, 'not_found')
		if (!id) return method === 'POST' ? create(body) : listed(teams)
		const team = teams.find((candidate) => candidate.id === id)
		if (!team) return failure(404, 'not_found')
		if (collection === 'members' && child)
			return method === 'PUT'
				? setMember(team, child, body.role)
				: changeMembers(
						team,
						team.members.filter((member) => member.person.id !== child),
					)
		if (method === 'DELETE') return remove(team)
		return Response.json(team)
	}
}

function failure(status: number, code: string, details: object = {}): Response {
	return Response.json({ code, message: code, status, details }, { status })
}
