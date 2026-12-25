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
