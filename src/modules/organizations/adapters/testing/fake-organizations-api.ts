import { slugOf, unusedSlug } from '#/shared/domain/identifiers'

interface Named {
	readonly id: string
	readonly name: string
}

interface FakeMember {
	readonly person: Named
	readonly role: string
}

export interface FakeOrganization extends Named {
	readonly role: string | null
	readonly members: readonly FakeMember[]
}

interface FakeTeam {
	readonly organization: string
	readonly members: readonly FakeMember[]
}

interface Body {
	readonly name: string
	readonly role: string
}

const karim = { id: 'karim.haddad@example.org', name: 'Karim Haddad' }
const lea = { id: 'lea.martin@example.org', name: 'Léa Martin' }
const tom = { id: 'tom.nguyen@example.org', name: 'Tom Nguyen' }
const people = [karim, lea, tom]

export const exampleOrganization: FakeOrganization = {
	id: 'exemple',
	name: 'Exemple',
	role: 'owner',
	members: [
		{ person: karim, role: 'owner' },
		{ person: lea, role: 'member' },
	],
}

const exampleTeams: readonly FakeTeam[] = [
	{
		organization: 'exemple',
		members: [
			{ person: karim, role: 'owner' },
			{ person: lea, role: 'developer' },
		],
	},
]

export function createFakeOrganizationsApi(): typeof fetch {
	let organizations: readonly FakeOrganization[] = [exampleOrganization]
	let teams = exampleTeams
	const usedIds = new Set(organizations.map(({ id }) => id))

	const isTaken = (name: string, renamed?: FakeOrganization) =>
		organizations.some(
			(other) => other !== renamed && slugOf(other.name) === slugOf(name),
		)
	const nameTaken = () =>
		failure(409, 'name_taken', { takenBy: 'organization' })
	const noContent = () => new Response(null, { status: 204 })

	const replace = (
		previous: FakeOrganization,
		changed: FakeOrganization,
	): void => {
		organizations = organizations.map((other) =>
			other === previous ? changed : other,
		)
	}

	const create = ({ name }: Body) => {
		if (isTaken(name)) return nameTaken()
		const id = unusedSlug(slugOf(name) ?? '', usedIds)
		usedIds.add(id)
		const created = { id, name, role: null, members: [] }
		organizations = [...organizations, created]
		return Response.json(created, { status: 201 })
	}

	const rename = (organization: FakeOrganization, { name }: Body) => {
		if (isTaken(name, organization)) return nameTaken()
		const renamed = { ...organization, name }
		replace(organization, renamed)
		return Response.json(renamed)
	}

	const remove = (organization: FakeOrganization) => {
		if (teams.some((team) => team.organization === organization.id))
			return failure(409, 'not_empty')
		organizations = organizations.filter((other) => other !== organization)
		return noContent()
	}

	const setMember = (
		organization: FakeOrganization,
		id: string,
		role: string,
	) => {
		const person = people.find((candidate) => candidate.id === id)
		if (!person) return failure(404, 'not_found')
		const member = { person, role }
		const { members } = organization
		replace(organization, {
			...organization,
			members: members.some((other) => other.person.id === id)
				? members.map((other) => (other.person.id === id ? member : other))
				: [...members, member],
		})
		return noContent()
	}

	const removeMember = (organization: FakeOrganization, id: string) => {
		const own = teams.filter((team) => team.organization === organization.id)
		const ledAlone = own.some(({ members }) => {
			const owners = members.filter(({ role }) => role === 'owner')
			return owners.length === 1 && owners[0]?.person.id === id
		})
		if (ledAlone) return failure(409, 'last_owner')
		const without = (members: readonly FakeMember[]) =>
			members.filter((member) => member.person.id !== id)
		teams = teams.map((team) =>
			team.organization === organization.id
				? { ...team, members: without(team.members) }
				: team,
		)
		replace(organization, {
			...organization,
			members: without(organization.members),
		})
		return noContent()
	}

	return async (input, init) => {
		init?.signal?.throwIfAborted()
		const method = init?.method ?? 'GET'
		const body = JSON.parse(String(init?.body ?? '{}')) as Body
		const [root, id, collection, child] = new URL(String(input)).pathname
			.split('/')
			.slice(3)
			.map(decodeURIComponent)

		if (root === 'people') return Response.json({ items: people })
		if (root !== 'organizations') return failure(404, 'not_found')
		if (!id) return create(body)
		const organization = organizations.find((candidate) => candidate.id === id)
		if (!organization) return failure(404, 'not_found')
		if (collection === 'members' && child)
			return method === 'PUT'
				? setMember(organization, child, body.role)
				: removeMember(organization, child)
		if (method === 'PATCH') return rename(organization, body)
		if (method === 'DELETE') return remove(organization)
		return Response.json(organization)
	}
}

function failure(status: number, code: string, details: object = {}): Response {
	return Response.json({ code, message: code, status, details }, { status })
}
