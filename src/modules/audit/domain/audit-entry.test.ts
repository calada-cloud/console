import { describe, expect, it } from 'vitest'
import { organizationId, serviceName } from '#/shared/domain/identifiers'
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
	organization: { id: organizationId('north'), name: 'North' },
	origin: { address: '10.8.0.4', via: 'console' },
} as const

const inTeam = { ...envelope, team: 'Atelier' } as const

const entries: readonly AuditEntry[] = [
	{
		...inTeam,
		id: '5',
		at: at(15),
		action: 'app.deploy',
		outcome: 'failed',
		service: serviceName('web'),
	},
	{
		...inTeam,
		id: '4',
		at: at(14),
		action: 'system.backup',
		outcome: 'allowed',
		service: serviceName('web-db'),
	},
	{
		...inTeam,
		id: '3',
		at: at(12),
		action: 'db.write',
		outcome: 'refused',
		reason: 'access',
		service: serviceName('web-db'),
		role: 'write',
	},
	{
		...inTeam,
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
		...inTeam,
		id: '1',
		at: at(7),
		action: 'quota.update',
		outcome: 'allowed',
	},
	{
		...envelope,
		id: '0',
		at: at(6),
		action: 'organization_member.set',
		outcome: 'allowed',
		member: 'Éric',
		role: 'owner',
		previousRole: 'member',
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
			'administration',
		])
	})

	it('is about a service, or else the team, or else the organization', () => {
		expect(entries.map(resourceOf)).toEqual([
			'web',
			'web-db',
			'web-db',
			'stats-db',
			'Atelier',
			'North',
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
				organisation: 'North',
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

	it('leaves the team out of what is about an organization', () => {
		const record = entries.slice(-1).map(recordOf)[0]

		expect(record).toMatchObject({
			organisation: 'North',
			ressource: 'North',
			details: {
				membre: 'Éric',
				role: 'responsable',
				ancien_role: 'membre',
			},
		})
		expect(record).not.toHaveProperty('equipe')
	})

	it('keeps the old name, and who left', () => {
		const about = {
			...envelope,
			id: '9',
			at: at(16),
			outcome: 'allowed',
		} as const

		expect(
			recordOf({
				...about,
				action: 'organization.update',
				previousName: 'South',
			}),
		).toMatchObject({
			ressource: 'North',
			details: { ancien_nom: 'South' },
		})
		expect(
			recordOf({
				...about,
				action: 'organization_member.remove',
				member: 'Éric',
			}),
		).toMatchObject({ details: { membre: 'Éric' } })
	})

	it('says the role someone has in a team', () => {
		expect(
			recordOf({
				...inTeam,
				id: '10',
				at: at(17),
				action: 'member.set',
				outcome: 'allowed',
				member: 'Éric',
				role: 'developer',
			}),
		).toMatchObject({
			ressource: 'Atelier',
			details: { membre: 'Éric', role: 'developpement' },
		})
	})

	it('leaves the details out when there are none', () => {
		expect(entries.slice(0, 1).map(recordOf)[0]).not.toHaveProperty('details')
	})
})

describe('an entry with only what the API says', () => {
	const bare = {
		id: '20',
		at: at(18),
		actor: { name: 'Ada' },
		action: 'other',
		contractAction: 'service.update',
		outcome: 'refused',
		errorCode: 'quota_exceeded',
		resource: 'web-db',
	} as const
	const nothing = {
		id: '21',
		at: at(18),
		actor: { name: 'Ada' },
		action: 'other',
		contractAction: 'organization.create',
		outcome: 'failed',
	} as const

	it('has a severity, a category and a resource', () => {
		expect([bare, nothing].map(severityOf)).toEqual(['attention', 'error'])
		expect(categoryOf(bare)).toBe('administration')
		expect([bare, nothing].map(resourceOf)).toEqual(['web-db', ''])
	})

	it('counts its refusal from its code', () => {
		expect(
			countRefusals(
				[bare, { ...bare, errorCode: 'forbidden' }, nothing],
				at(0),
			),
		).toEqual({ access: 1, limits: 1 })
	})

	it('is written without what it does not have', () => {
		expect(recordOf(bare)).toEqual({
			id: '20',
			date: '2027-01-12T18:00:00.000Z',
			gravite: 'attention',
			acteur: { nom: 'Ada' },
			action: 'service.update',
			ressource: 'web-db',
			resultat: 'refuse',
			details: { erreur: 'quota_exceeded' },
		})
		expect(recordOf(nothing)).not.toHaveProperty('ressource')
		expect(recordOf(nothing)).not.toHaveProperty('details')
	})
})
