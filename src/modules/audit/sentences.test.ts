import { describe, expect, it } from 'vitest'
import { organizationId } from '#/shared/domain/identifiers'
import type { AuditEntry, AuditEvent } from './domain/audit-entry'
import { sentenceOf, summaryOf } from './sentences'

const entryOf = (event: AuditEvent): AuditEntry => ({
	id: '1',
	at: new Date('2027-01-12T12:00:00Z'),
	actor: { name: 'Ada', kind: 'person' },
	organization: { id: organizationId('north'), name: 'North' },
	origin: { address: '10.8.0.4', via: 'console' },
	...event,
})

const joinsTeam = {
	action: 'member.set',
	outcome: 'allowed',
	team: 'Atelier',
	member: 'Éric',
	role: 'viewer',
} as const

const joinsOrganization = {
	action: 'organization_member.set',
	outcome: 'allowed',
	member: 'Éric',
	role: 'owner',
} as const

describe('sentences about members', () => {
	it.each<[AuditEvent, string, string]>([
		[joinsTeam, "a rejoint l'équipe Atelier", "Arrivée d'Éric"],
		[
			{ ...joinsTeam, previousRole: 'developer' },
			"a maintenant le rôle « Lecture » dans l'équipe Atelier",
			"Rôle d'Éric : Lecture",
		],
		[
			joinsOrganization,
			"a rejoint l'organisation North comme responsable",
			"Arrivée d'Éric",
		],
		[
			{ ...joinsOrganization, previousRole: 'member' },
			"est maintenant responsable de l'organisation North",
			'Éric devient responsable',
		],
	])('tells an arrival from a change of role (%#)', (event, rest, summary) => {
		const entry = entryOf(event)

		expect(sentenceOf(entry)).toEqual({ subject: 'Éric', rest })
		expect(summaryOf(entry)).toBe(summary)
	})
})

describe('sentences about what the console does not know', () => {
	it.each<[AuditEvent, string, string]>([
		[
			{
				action: 'other',
				contractAction: 'service.update',
				outcome: 'allowed',
				resource: 'web-db',
			},
			"a fait l'action service.update sur web-db",
			'Action service.update',
		],
		[
			{
				action: 'other',
				contractAction: 'service.create',
				outcome: 'refused',
				errorCode: 'quota_exceeded',
				resource: 'web-db',
			},
			"s'est vu refuser l'action service.create sur web-db (quota_exceeded)",
			'Action service.create refusée, quota_exceeded',
		],
		[
			{
				action: 'other',
				contractAction: 'organization.create',
				outcome: 'failed',
				errorCode: 'unavailable',
			},
			"n'a pas pu faire l'action organization.create (unavailable)",
			'Action organization.create échouée, unavailable',
		],
	])('tells the action and the resource (%#)', (event, rest, summary) => {
		const entry = entryOf(event)

		expect(sentenceOf(entry)).toEqual({ subject: 'Ada', rest })
		expect(summaryOf(entry)).toBe(summary)
	})
})
