import { describe, expect, it } from 'vitest'
import { serviceName } from '#/shared/domain/identifiers'
import { parseBytes } from '#/shared/domain/resources'
import { type AuditEntry, countRefusals, isRefusal } from './audit-entry'

const at = (hour: number) => new Date(2027, 0, 12, hour)

const entries: readonly AuditEntry[] = [
	{
		id: '3',
		at: at(14),
		actor: 'Ada',
		action: 'app.deploy',
		service: serviceName('web'),
	},
	{
		id: '2',
		at: at(12),
		actor: 'export',
		action: 'access.refused',
		service: serviceName('web-db'),
		role: 'write',
	},
	{
		id: '1',
		at: at(8),
		actor: 'Ada',
		action: 'limit.exceeded',
		serviceKind: 'db',
		maximum: { resource: 'memory', amount: parseBytes('16Gi') },
	},
]

describe('refusals', () => {
	it('tells a refusal from a change', () => {
		expect(entries.map(isRefusal)).toEqual([false, true, true])
	})

	it('counts them by cause since a date', () => {
		expect(countRefusals(entries, at(8))).toEqual({ access: 1, limits: 1 })
		expect(countRefusals(entries, at(9))).toEqual({ access: 1, limits: 0 })
	})
})
