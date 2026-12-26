import { describe, expect, it, vi } from 'vitest'
import { LastTeamOwner } from '#/modules/teams/domain/team'
import {
	ApiFailure,
	createHttpClient,
	InvalidResponse,
} from '#/shared/adapters/http-client'
import { Forbidden, NotFound } from '#/shared/domain/errors'
import { organizationId } from '#/shared/domain/identifiers'
import {
	OrganizationNameTaken,
	OrganizationNotEmpty,
} from '../domain/organization'
import { AlreadyMember } from '../domain/people'
import { createHttpOrganizations } from './http-organizations'
import { describeOrganizationsPort } from './organizations-port.contract'
import {
	createFakeOrganizationsApi,
	exampleOrganization,
} from './testing/fake-organizations-api'

const exemple = organizationId('exemple')
const karim = 'karim.haddad@example.org'
const lea = 'lea.martin@example.org'
const tom = 'tom.nguyen@example.org'

function organizationsOn(fetch: typeof globalThis.fetch) {
	const http = createHttpClient({
		baseUrl: 'http://api.test',
		authentication: {
			token: async () => 't',
			renew: () => Promise.reject(new Error('renew')),
		},
		fetch,
	})
	return createHttpOrganizations({ http })
}

const answering = (body: unknown, status = 200) =>
	organizationsOn(async () => Response.json(body, { status }))

const refusing = (status: number, code: string, details: object = {}) =>
	answering({ code, message: `Message of ${code}`, status, details }, status)

const sent = (fetch: ReturnType<typeof vi.fn<typeof globalThis.fetch>>) =>
	fetch.mock.calls.map(([input, init]) => {
		const { pathname, search } = new URL(String(input))
		return {
			method: init?.method,
			path: `${pathname}${search}`,
			...(init?.body !== undefined && { body: JSON.parse(String(init.body)) }),
		}
	})

describeOrganizationsPort('http', () => ({
	port: organizationsOn(createFakeOrganizationsApi()),
	organization: exemple,
}))

describe('http organizations', () => {
	it('translates the example of the contract', async () => {
		const found = await organizationsOn(createFakeOrganizationsApi()).get(
			exemple,
		)

		expect(found).toEqual({
			id: 'exemple',
			name: 'Exemple',
			members: [
				{ id: karim, name: 'Karim Haddad', role: 'owner' },
				{ id: lea, name: 'Léa Martin', role: 'member' },
			],
		})
	})

	it('ignores the fields it does not know', async () => {
		const found = await answering({
			...exampleOrganization,
			colour: 'blue',
		}).get(exemple)

		expect(found).not.toHaveProperty('colour')
	})

	it('reads the people of the platform from the contract', async () => {
		const fetch = vi.fn<typeof globalThis.fetch>(async () =>
			Response.json({ items: [{ id: lea, name: 'Léa Martin', extra: 1 }] }),
		)

		const people = await organizationsOn(fetch).people()

		expect(people).toEqual([{ id: lea, name: 'Léa Martin' }])
		expect(sent(fetch)).toEqual([{ method: 'GET', path: '/api/v1/people' }])
	})

	it('creates and renames with the body of the contract', async () => {
		const fetch = vi.fn(createFakeOrganizationsApi())
		const port = organizationsOn(fetch)

		await port.create(' Exemple Labo ')
		await port.rename(exemple, ' Exemple Groupe ')

		expect(sent(fetch)).toEqual([
			{
				method: 'POST',
				path: '/api/v1/organizations',
				body: { name: 'Exemple Labo' },
			},
			{
				method: 'PATCH',
				path: '/api/v1/organizations/exemple',
				body: { name: 'Exemple Groupe' },
			},
		])
	})

	it('reads the organization again after a change of members', async () => {
		const fetch = vi.fn(createFakeOrganizationsApi())

		await organizationsOn(fetch).addMember(exemple, {
			person: tom,
			role: 'member',
		})

		const path = '/api/v1/organizations/exemple'
		expect(sent(fetch)).toEqual([
			{ method: 'GET', path },
			{
				method: 'PUT',
				path: `${path}/members/tom.nguyen%40example.org`,
				body: { role: 'member' },
			},
			{ method: 'GET', path },
		])
	})

	it('sends no change for a member added twice or someone absent', async () => {
		const fetch = vi.fn(createFakeOrganizationsApi())
		const port = organizationsOn(fetch)

		await expect(
			port.addMember(exemple, { person: lea, role: 'owner' }),
		).rejects.toThrow(AlreadyMember)
		await expect(
			port.setRole(exemple, { person: tom, role: 'owner' }),
		).rejects.toThrow(NotFound)
		await expect(port.removeMember(exemple, tom)).rejects.toThrow(NotFound)

		expect(sent(fetch).map(({ method }) => method)).toEqual([
			'GET',
			'GET',
			'GET',
		])
	})

	it('says when the last owner of a team would leave', async () => {
		const port = organizationsOn(createFakeOrganizationsApi())

		await expect(port.removeMember(exemple, karim)).rejects.toThrow(
			LastTeamOwner,
		)
	})

	it('says when the organization still has a team', async () => {
		await expect(refusing(409, 'not_empty').delete(exemple)).rejects.toThrow(
			OrganizationNotEmpty,
		)
	})

	it('says when the name is taken', async () => {
		const port = refusing(409, 'name_taken', { takenBy: 'organization' })

		await expect(port.create('Exemple')).rejects.toThrow(OrganizationNameTaken)
		await expect(port.rename(exemple, 'Exemple')).rejects.toThrow(
			OrganizationNameTaken,
		)
	})

	it.each(['invalid_request', 'something_new'])(
		'keeps the message of %s',
		async (code) => {
			const failed = refusing(409, code).create('Fabrique')

			await expect(failed).rejects.toThrow(ApiFailure)
			await expect(failed).rejects.toMatchObject({
				code,
				message: `Message of ${code}`,
			})
		},
	)

	it.each([
		[
			'an unknown role',
			{ members: [{ person: { id: karim, name: 'K' }, role: 'admin' }] },
		],
		['no members', { members: undefined }],
		[
			'a nameless person',
			{ members: [{ person: { id: karim }, role: 'owner' }] },
		],
		['a malformed id', { id: 'Mon Exemple' }],
		['no name', { name: null }],
	])('refuses an organization with %s', async (_, changes) => {
		await expect(
			answering({ ...exampleOrganization, ...changes }).get(exemple),
		).rejects.toThrow(InvalidResponse)
	})

	it('refuses people without items', async () => {
		await expect(answering([]).people()).rejects.toThrow(InvalidResponse)
	})

	it.each([
		[403, 'forbidden', Forbidden],
		[404, 'not_found', NotFound],
	])('translates a %i', async (status, code, error) => {
		const port = refusing(status, code)

		await expect(port.get(exemple)).rejects.toThrow(error)
		await expect(port.create('Fabrique')).rejects.toThrow(error)
		await expect(port.rename(exemple, 'Fabrique')).rejects.toThrow(error)
		await expect(port.delete(exemple)).rejects.toThrow(error)
		await expect(port.removeMember(exemple, lea)).rejects.toThrow(error)
		await expect(port.people()).rejects.toThrow(error)
	})

	it('stops reading when aborted', async () => {
		const port = organizationsOn(createFakeOrganizationsApi())
		const signal = AbortSignal.abort()
		const aborted = { name: 'AbortError' }

		await expect(port.get(exemple, signal)).rejects.toMatchObject(aborted)
		await expect(port.people(signal)).rejects.toMatchObject(aborted)
	})
})
