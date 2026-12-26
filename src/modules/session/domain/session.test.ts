import { describe, expect, it } from 'vitest'
import type { MemberRole, Team } from '#/modules/teams/domain/team'
import { Forbidden, NotFound } from '#/shared/domain/errors'
import { organizationId, projectId, teamId } from '#/shared/domain/identifiers'
import {
	canChangeServices,
	canCreateProjects,
	findOrganization,
	findProject,
	isInfra,
	type Project,
	placeOf,
	projectsIn,
	type ReachableOrganization,
	type Role,
	requireInfra,
	requireManager,
	requireServiceChanges,
	requireTeamPage,
	type Session,
} from './session'

const organizationOf = (id: string, name: string, manages: boolean) => ({
	id: organizationId(id),
	name,
	manages,
})
const north = organizationOf('north', 'North', true)
const south = organizationOf('south', 'South', false)
const empty = organizationOf('empty', 'Empty', true)

function projectOf(organization: ReachableOrganization, id: string): Project {
	return {
		id: projectId(id),
		name: id,
		organization,
		team: { id: teamId('web'), name: 'Web' },
		memberRole: undefined,
	}
}

const shop = projectOf(north, 'shop')
const billing = projectOf(north, 'billing')
const lab = projectOf(south, 'lab')

function sessionWith(role: Role): Session {
	return {
		user: { id: 'ada', name: 'Ada', title: 'Équipe infra' },
		role,
		organizations: [north, south, empty],
		projects: [shop, lab, billing],
		currentProject: billing,
	}
}

function teamWhereAdaIs(role: MemberRole | undefined): Team {
	return {
		id: teamId('web'),
		name: 'Web',
		organization: south,
		projects: [],
		members: role ? [{ id: 'ada', name: 'Ada', role }] : [],
	}
}

describe('session', () => {
	it('lets the infra team reach the infrastructure', () => {
		expect(isInfra(sessionWith('infra'))).toBe(true)
		expect(() => requireInfra(sessionWith('infra'))).not.toThrow()
	})

	it.each([
		['infra', undefined, true],
		['infra', 'viewer', true],
		['developer', 'owner', true],
		['developer', 'developer', true],
		['developer', 'viewer', false],
	] as const)(
		'lets %s with the team role %s change services: %s',
		(role, memberRole, allowed) => {
			const session = sessionWith(role)
			const project = { ...shop, memberRole }

			expect(canChangeServices(session, project)).toBe(allowed)
			const enter = () => requireServiceChanges(session, project)
			if (allowed) expect(enter).not.toThrow()
			else expect(enter).toThrow(Forbidden)
		},
	)

	it('opens a team to its owners and to who manages the organization', () => {
		const session = sessionWith('developer')

		expect(() =>
			requireTeamPage(session, south, teamWhereAdaIs('owner')),
		).not.toThrow()
		expect(() =>
			requireTeamPage(session, south, teamWhereAdaIs('developer')),
		).toThrow(Forbidden)
		expect(() =>
			requireTeamPage(session, north, teamWhereAdaIs(undefined)),
		).not.toThrow()
	})

	it.each([
		['infra', undefined, true],
		['developer', 'owner', true],
		['developer', 'developer', false],
		['developer', 'viewer', false],
		['developer', undefined, false],
	] as const)(
		'lets %s with the team role %s create projects: %s',
		(role, memberRole, allowed) => {
			expect(
				canCreateProjects(sessionWith(role), teamWhereAdaIs(memberRole)),
			).toBe(allowed)
		},
	)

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

	it('finds an organization, and hides the others', () => {
		expect(findOrganization(sessionWith('developer'), 'south')).toBe(south)
		expect(() => findOrganization(sessionWith('infra'), 'other')).toThrow(
			NotFound,
		)
	})

	it('keeps an organization to those who manage it', () => {
		expect(() => requireManager(north)).not.toThrow()
		expect(() => requireManager(south)).toThrow(Forbidden)
	})

	it('lists the projects of one organization', () => {
		expect(projectsIn(sessionWith('infra'), north)).toEqual([shop, billing])
	})
})

describe('place', () => {
	const session = sessionWith('infra')

	it.each([
		['the last project opened', {}, north, billing],
		['the project of the address', { project: 'lab' }, south, lab],
		['the organization of the address', { organization: 'south' }, south, lab],
		[
			'the last project, in its own organization',
			{ organization: 'north' },
			north,
			billing,
		],
		[
			'an organization without project',
			{ organization: 'empty' },
			empty,
			undefined,
		],
		['the last project, on an unknown page', { project: '?' }, north, billing],
	])('is %s', (_, visited, organization, project) => {
		expect(placeOf(session, visited)).toEqual({ organization, project })
	})

	it('knows the last project by its id', () => {
		const copied = { ...session, currentProject: { ...billing } }
		expect(placeOf(copied, { organization: 'north' }).project).toEqual(billing)
	})

	it('is the first organization when there is no project', () => {
		expect(
			placeOf({ ...session, projects: [], currentProject: undefined }, {}),
		).toEqual({ organization: north, project: undefined })
	})
})
