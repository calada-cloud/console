import { describe, expect, it } from 'vitest'
import {
	type Beneficiary,
	type Grant,
	withGrant,
	withoutAccess,
	withoutGrant,
} from './access'

const application: Beneficiary = {
	kind: 'application',
	id: 'boutique-api',
	name: 'boutique-api',
}
const member: Beneficiary = {
	kind: 'member',
	id: 'lea.martin',
	name: 'Léa Martin',
}
const access: readonly Grant[] = [{ beneficiary: application, role: 'read' }]

describe('access', () => {
	it('offers only those who have none yet', () => {
		const namesake: Beneficiary = { ...member, id: 'boutique-api' }

		expect(withoutAccess([application, member, namesake], access)).toEqual([
			member,
			namesake,
		])
	})

	it('adds a beneficiary', () => {
		const granted: Grant = { beneficiary: member, role: 'write' }

		expect(withGrant(access, granted)).toEqual([...access, granted])
	})

	it('keeps one role per beneficiary', () => {
		const granted: Grant = { beneficiary: application, role: 'admin' }

		expect(withGrant(access, granted)).toEqual([granted])
	})

	it('removes one beneficiary and not its namesake', () => {
		const namesake: Grant = {
			beneficiary: { ...member, id: 'boutique-api' },
			role: 'write',
		}

		expect(withoutGrant([...access, namesake], application)).toEqual([namesake])
	})
})
