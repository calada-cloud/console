import { describe, expect, it } from 'vitest'
import { serviceName } from '#/shared/domain/identifiers'
import { parseBytes } from '#/shared/domain/resources'
import {
	type AuditEntry,
	categoryOf,
	countRefusals,
	resourceOf,
	severityOf,
} from './audit-entry'
import { recordOf } from './audit-record'

const at = (hour: number) => new Date(Date.UTC(2027, 0, 12, hour))

const envelope = {
	actor: { name: 'Ada', kind: 'person' },
	team: 'Atelier',
	origin: { address: '10.8.0.4', via: 'console' },
} as const

const entries: readonly AuditEntry[] = [
	{
		...envelope,
		id: '5',
		at: at(15),
		action: 'app.deploy',
		outcome: 'failed',
		service: serviceName('web'),
	},
	{
		...envelope,
		id: '4',
		at: at(14),
		action: 'system.backup',
		outcome: 'allowed',
		service: serviceName('web-db'),
	},
	{
		...envelope,
		id: '3',
		at: at(12),
		action: 'db.write',
		outcome: 'refused',
		reason: 'access',
		service: serviceName('web-db'),
		role: 'write',
	},
	{
		...envelope,
		id: '2',
		at: at(8),
		action: 'db.create',
		outcome: 'refused',
		reason: 'maximum',
		service: serviceName('stats-db'),
		serviceKind: 'db',
		maximum: { resource: 'memory', amount: parseBytes('16Gi') },
	},
	{
		...envelope,
		id: '1',
		at: at(7),
		action: 'quota.update',
		outcome: 'allowed',
	},
]

describe('audit entry', () => {
	it('deduces the severity from the outcome', () => {
		expect(entries.map(severityOf)).toEqual([
			'error',
			'info',
			'attention',
			'attention',
			'info',
		])
	})

	it('deduces the category from the action', () => {
		expect(entries.map(categoryOf)).toEqual([
			'administration',
			'system',
			'data',
			'administration',
			'administration',
		])
	})

	it('is about a service, or else about the team', () => {
		expect(entries.map(resourceOf)).toEqual([
			'web',
			'web-db',
			'web-db',
			'stats-db',
			'Atelier',
		])
	})

	it('counts the refusals by cause since a date', () => {
		expect(countRefusals(entries, at(8))).toEqual({ access: 1, limits: 1 })
		expect(countRefusals(entries, at(9))).toEqual({ access: 1, limits: 0 })
	})
})

describe('audit record', () => {
	it('writes an entry with the words of the query', () => {
		expect(entries.slice(2, 4).map(recordOf)).toEqual([
			{
				id: '3',
				date: '2027-01-12T12:00:00.000Z',
				gravite: 'attention',
				acteur: { nom: 'Ada', type: 'personne' },
				action: 'db.write',
				ressource: 'web-db',
				equipe: 'Atelier',
				resultat: 'refuse',
				origine: { ip: '10.8.0.4', via: 'console' },
				details: { motif: 'acces_manquant', droit_requis: 'ecriture' },
			},
			expect.objectContaining({
				action: 'db.create',
				details: {
					motif: 'limite_depassee',
					limite: expect.stringMatching(/^16\sGo$/),
				},
			}),
		])
	})

	it('leaves the details out when there are none', () => {
		expect(entries.slice(0, 1).map(recordOf)[0]).not.toHaveProperty('details')
	})
})
