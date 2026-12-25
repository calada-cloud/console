import { describe, expect, it } from 'vitest'
import { Forbidden, NotFound } from '#/shared/domain/errors'
import { projectId, teamId } from '#/shared/domain/identifiers'
import {
	findProject,
	isInfra,
	type Project,
	type Role,
	requireInfra,
	type Session,
} from './session'

const boutique: Project = {
	id: projectId('boutique'),
	name: 'Boutique',
	team: { id: teamId('produit-web'), name: 'Produit web' },
}

function sessionWith(role: Role): Session {
	return {
		user: { id: 'ada', name: 'Ada', title: 'Équipe infra' },
		role,
		projects: [boutique],
		currentProject: boutique,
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
		expect(findProject(sessionWith('developer'), 'boutique')).toBe(boutique)
	})

	it('hides a project outside the session', () => {
		expect(() => findProject(sessionWith('infra'), 'ventes')).toThrow(NotFound)
	})
})
