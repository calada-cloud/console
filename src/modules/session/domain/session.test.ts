import { describe, expect, it } from 'vitest'
import { Forbidden, NotFound } from '#/shared/domain/errors'
import { organizationId, projectId, teamId } from '#/shared/domain/identifiers'
import {
	findProject,
	isInfra,
	type Organization,
	organizationsOf,
	type Project,
	projectsIn,
	type Role,
	requireInfra,
	type Session,
} from './session'

const north: Organization = { id: organizationId('north'), name: 'North' }
const south: Organization = { id: organizationId('south'), name: 'South' }

function projectOf(organization: Organization, id: string): Project {
	return {
		id: projectId(id),
		name: id,
		organization,
		team: { id: teamId('web'), name: 'Web' },
	}
}

const shop = projectOf(north, 'shop')
const billing = projectOf(north, 'billing')
const lab = projectOf(south, 'lab')

function sessionWith(role: Role): Session {
	return {
		user: { id: 'ada', name: 'Ada', title: 'Équipe infra' },
		role,
		projects: [shop, lab, billing],
		currentProject: shop,
	}
}

describe('session', () => {
	it('lets the infra team reach the infrastructure', () => {
		expect(isInfra(sessionWith('infra'))).toBe(true)
		expect(() => requireInfra(sessionWith('infra'))).not.toThrow()
	})

	it('keeps developers out of the infrastructure', () => {
		expect(isInfra(sessionWith('developer'))).toBe(false)
		expect(() => requireInfra(sessionWith('developer'))).toThrow(Forbidden)
	})

	it('finds a project of the session', () => {
		expect(findProject(sessionWith('developer'), 'shop')).toBe(shop)
	})

	it('hides a project outside the session', () => {
		expect(() => findProject(sessionWith('infra'), 'other')).toThrow(NotFound)
	})

	it('summarizes each organization once', () => {
		expect(organizationsOf(sessionWith('infra'))).toEqual([
			{ organization: north, firstProject: shop, projectCount: 2 },
			{ organization: south, firstProject: lab, projectCount: 1 },
		])
	})

	it('lists the projects of one organization', () => {
		expect(projectsIn(sessionWith('infra'), north)).toEqual([shop, billing])
	})
})
