import { describe, expect, it } from 'vitest'
import { organizationId } from '#/shared/domain/identifiers'
import {
	canChangeRole,
	hasOwner,
	type OrganizationDetails,
	type OrganizationMember,
	orderedMembers,
} from './organization'
import { candidatesFor, distinctPeople } from './people'

const ada: OrganizationMember = { id: 'ada', name: 'Ada', role: 'member' }
const eric: OrganizationMember = { id: 'eric', name: 'Éric', role: 'member' }
const zoe: OrganizationMember = { id: 'zoe', name: 'Zoé', role: 'owner' }

const organizationWith = (
	...members: readonly OrganizationMember[]
): OrganizationDetails => ({
	id: organizationId('north'),
	name: 'North',
	members,
})

describe('organization', () => {
	it('lists its owners first, then its members by name', () => {
		expect(orderedMembers(organizationWith(eric, ada, zoe))).toEqual([
			zoe,
			ada,
			eric,
		])
	})

	it('may have nobody in charge', () => {
		expect(hasOwner(organizationWith(ada, zoe))).toBe(true)
		expect(hasOwner(organizationWith(ada))).toBe(false)
		expect(hasOwner(organizationWith())).toBe(false)
	})

	it('lets nobody change their own role', () => {
		expect(canChangeRole(zoe, ada)).toBe(true)
		expect(canChangeRole(zoe, zoe)).toBe(false)
	})
})

describe('people', () => {
	it('lists each person once, by name', () => {
		expect(distinctPeople([zoe, ada, eric, zoe])).toEqual([
			{ id: 'ada', name: 'Ada' },
			{ id: 'eric', name: 'Éric' },
			{ id: 'zoe', name: 'Zoé' },
		])
	})

	it('proposes those who did not join yet', () => {
		expect(candidatesFor([ada], [ada, zoe])).toEqual([zoe])
	})
})
