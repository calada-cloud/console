import { beforeEach, describe, expect, it } from 'vitest'
import { createHttpClient } from '#/shared/adapters/http-client'
import {
	createFakeApi,
	developerAccount,
	type FakeAccount,
	infraAccount,
} from '#/shared/adapters/testing/fake-api'
import { NoOrganization } from '#/shared/domain/errors'
import { projectId } from '#/shared/domain/identifiers'
import { createHttpSession } from './http-session'
import { describeSessionPort } from './session-port.contract'

const baseUrl = 'http://api.test'

function sessionOf(account: FakeAccount) {
	const http = createHttpClient({
		baseUrl,
		authentication: {
			token: async () => 'token',
			renew: () => Promise.reject(new Error('Unexpected renewal')),
		},
		fetch: createFakeApi(baseUrl, account),
	})
	return createHttpSession({ http, storage: sessionStorage })
}

describeSessionPort('http', (role) => {
	sessionStorage.clear()
	return sessionOf(role === 'infra' ? infraAccount : developerAccount)
})

describe('http session', () => {
	beforeEach(() => sessionStorage.clear())

	it('refuses a person without organization', async () => {
		const port = sessionOf({ ...developerAccount, organizations: [] })

		await expect(port.current()).rejects.toThrow(NoOrganization)
	})

	it('has no member role where the API gives none', async () => {
		const session = await sessionOf(infraAccount).current()

		expect(session.projects[0]?.memberRole).toBeUndefined()
		expect(session.user.title).toBe('Équipe infra')
	})

	it('lets an owner manage the organization, and nobody else', async () => {
		const session = await sessionOf({
			...developerAccount,
			organizations: [
				{ id: 'exemple', name: 'Exemple', role: 'owner' },
				{ id: 'exemple-labo', name: 'Exemple Labo', role: 'member' },
			],
		}).current()

		expect(session.organizations.map(({ manages }) => manages)).toEqual([
			true,
			false,
		])
		expect(session.projects[0]?.memberRole).toBe('developer')
		expect(session.user.title).toBe('')
	})

	it('stores the opened project under the person', async () => {
		await sessionOf(developerAccount).openProject(projectId('boutique'))

		expect(
			sessionStorage.getItem(
				`calada.session.${developerAccount.session.person.id}.project`,
			),
		).toBe('boutique')
	})

	it('has no current project without a project', async () => {
		const session = await sessionOf({
			...developerAccount,
			projects: [],
		}).current()

		expect(session.currentProject).toBeUndefined()
	})
})
