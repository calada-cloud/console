import { describe, expect, it, vi } from 'vitest'
import { AlreadyMember } from '#/modules/organizations/domain/people'
import {
	ApiFailure,
	createHttpClient,
	InvalidResponse,
} from '#/shared/adapters/http-client'
import { Forbidden, NotFound } from '#/shared/domain/errors'
import { organizationId, teamId } from '#/shared/domain/identifiers'
import { TeamNameTaken } from '../domain/create-team'
import { LastTeamOwner, TeamNotEmpty } from '../domain/team'
import { createHttpTeams } from './http-teams'
import { describeTeamsPort } from './teams-port.contract'
import { createFakeTeamsApi, exampleTeam } from './testing/fake-teams-api'

const team = teamId('produit-web')
const karim = 'karim.haddad@example.org'
const lea = 'lea.martin@example.org'
const request = {
	name: 'Atelier',
	organization: organizationId('exemple'),
	project: 'Plans',
	owner: karim,
}

function teamsOn(fetch: typeof globalThis.fetch) {
	const http = createHttpClient({
		baseUrl: 'http://api.test',
		authentication: {
			token: async () => 't',
			renew: () => Promise.reject(new Error('renew')),
		},
		fetch,
	})
	return createHttpTeams({ http })
}

const answering = (body: unknown, status = 200) =>
	teamsOn(async () => Response.json(body, { status }))

const refusing = (status: number, code: string, details: object = {}) =>
	answering({ code, message: `Message of ${code}`, status, details }, status)

const sent = (fetch: ReturnType<typeof vi.fn<typeof globalThis.fetch>>) =>
	fetch.mock.calls.map(([input, init]) => ({
		method: init?.method,
		path: new URL(String(input)).pathname,
		...(init?.body !== undefined && { body: JSON.parse(String(init.body)) }),
	}))

describeTeamsPort('http', () => ({
	port: teamsOn(createFakeTeamsApi()),
	team,
}))

describe('http teams', () => {
	it('translates the example of the contract', async () => {
		const found = await teamsOn(createFakeTeamsApi()).get(team)

		expect(found).toEqual({
			id: 'produit-web',
			name: 'Produit web',
			organization: { id: 'exemple', name: 'Exemple' },
			projects: [{ id: 'boutique', name: 'Boutique' }],
			members: [
				{ id: karim, name: 'Karim Haddad', role: 'owner' },
				{ id: lea, name: 'Léa Martin', role: 'developer' },
				{
					id: 'paul.girard@example.org',
					name: 'Paul Girard',
					role: 'viewer',
				},
			],
		})
	})

	it('ignores the fields it does not know', async () => {
		const found = await answering({ ...exampleTeam, colour: 'blue' }).get(team)

		expect(found).not.toHaveProperty('colour')
	})

	it('creates with the body of the contract', async () => {
		const fetch = vi.fn(createFakeTeamsApi())

		await teamsOn(fetch).create(request)

		expect(sent(fetch)).toEqual([
			{
				method: 'POST',
				path: '/api/v1/teams',
				body: {
					name: 'Atelier',
					organization: { id: 'exemple' },
					project: { name: 'Plans' },
					owner: karim,
				},
			},
		])
	})

	it('creates a project with the body of the contract', async () => {
		const fetch = vi.fn(createFakeTeamsApi())

		await teamsOn(fetch).createProject(team, 'Vitrine')

		expect(sent(fetch)).toEqual([
			{
				method: 'POST',
				path: '/api/v1/projects',
				body: { team: 'produit-web', name: 'Vitrine' },
			},
		])
	})

	it('reads the team again after a change of members', async () => {
		const fetch = vi.fn(createFakeTeamsApi())

		await teamsOn(fetch).removeMember(team, lea)

		expect(sent(fetch)).toEqual([
			{
				method: 'DELETE',
				path: '/api/v1/teams/produit-web/members/lea.martin%40example.org',
			},
			{ method: 'GET', path: '/api/v1/teams/produit-web' },
		])
	})

	it('adds nobody who is already a member, and sends no change', async () => {
		const fetch = vi.fn(createFakeTeamsApi())

		await expect(
			teamsOn(fetch).addMember(team, { person: lea, role: 'viewer' }),
		).rejects.toThrow(AlreadyMember)

		expect(sent(fetch).map(({ method }) => method)).toEqual(['GET'])
	})

	it('changes the role of nobody who is not a member', async () => {
		const fetch = vi.fn(createFakeTeamsApi())

		await expect(
			teamsOn(fetch).setRole(team, {
				person: 'julie.caron@example.org',
				role: 'viewer',
			}),
		).rejects.toThrow(NotFound)

		expect(sent(fetch).map(({ method }) => method)).toEqual(['GET'])
	})

	it('says when the last owner would leave', async () => {
		const port = teamsOn(createFakeTeamsApi())

		await expect(port.removeMember(team, karim)).rejects.toThrow(LastTeamOwner)
		await expect(
			port.setRole(team, { person: karim, role: 'viewer' }),
		).rejects.toThrow(LastTeamOwner)
	})

	it('says when the team still has a service', async () => {
		await expect(refusing(409, 'not_empty').delete(team)).rejects.toThrow(
			TeamNotEmpty,
		)
	})

	it.each(['team', 'project'] as const)(
		'says the name of the %s is taken',
		async (field) => {
			await expect(
				refusing(409, 'name_taken', { takenBy: field }).create(request),
			).rejects.toEqual(new TeamNameTaken(field))
		},
	)

	it.each([
		['name_taken', { takenBy: 'organization' }],
		['name_taken', {}],
		['invalid_request', { fields: [{ path: '/owner', problem: 'Unknown.' }] }],
		['something_new', {}],
	])('keeps the message of %s %o', async (code, details) => {
		const failure = refusing(409, code, details).create(request)

		await expect(failure).rejects.toThrow(ApiFailure)
		await expect(failure).rejects.toMatchObject({
			code,
			message: `Message of ${code}`,
		})
	})

	it.each([
		[
			'an unknown role',
			{ members: [{ person: { id: karim, name: 'K' }, role: 'admin' }] },
		],
		['no member', { members: [] }],
		['a malformed id', { id: 'Produit Web' }],
		['no organization', { organization: null }],
	])('refuses a team with %s', async (_, changes) => {
		await expect(
			answering({ ...exampleTeam, ...changes }).get(team),
		).rejects.toThrow(InvalidResponse)
	})

	it('refuses a list without items', async () => {
		await expect(answering([exampleTeam]).list()).rejects.toThrow(
			InvalidResponse,
		)
	})

	it.each([
		[403, 'forbidden', Forbidden],
		[404, 'not_found', NotFound],
	])('translates a %i', async (status, code, error) => {
		const port = refusing(status, code)

		await expect(port.list()).rejects.toThrow(error)
		await expect(port.create(request)).rejects.toThrow(error)
		await expect(port.removeMember(team, lea)).rejects.toThrow(error)
		await expect(port.delete(team)).rejects.toThrow(error)
	})

	it('stops reading when aborted', async () => {
		const port = teamsOn(createFakeTeamsApi())
		const signal = AbortSignal.abort()
		const aborted = { name: 'AbortError' }

		await expect(port.list(signal)).rejects.toMatchObject(aborted)
		await expect(
			port.ofOrganization(request.organization, signal),
		).rejects.toMatchObject(aborted)
		await expect(port.get(team, signal)).rejects.toMatchObject(aborted)
	})
})
