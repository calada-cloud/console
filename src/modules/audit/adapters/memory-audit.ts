import type { MemorySandbox } from '#/modules/sandbox/adapters/memory-sandbox'
import { NotFound } from '#/shared/domain/errors'
import { serviceName } from '#/shared/domain/identifiers'
import type { AuditPort } from '../domain/audit.port'
import type { AuditEntry } from '../domain/audit-entry'

function sampleEntries(
	now: Date,
): Readonly<Record<string, readonly AuditEntry[]>> {
	const daysAgo = (days: number, hours: number, minutes: number) =>
		new Date(
			now.getFullYear(),
			now.getMonth(),
			now.getDate() - days,
			hours,
			minutes,
		)
	const minutesAgo = (minutes: number) =>
		new Date(now.getTime() - minutes * 60_000)

	return {
		boutique: [
			{
				id: 'evt_b3',
				at: minutesAgo(12),
				actor: 'Léa Martin',
				action: 'app.deploy',
				service: serviceName('boutique-web'),
			},
			{
				id: 'evt_b2',
				at: daysAgo(1, 17, 42),
				actor: 'Karim Haddad',
				action: 'access.grant',
				service: serviceName('boutique-db'),
				beneficiary: 'boutique-api',
				role: 'write',
			},
			{
				id: 'evt_b1',
				at: daysAgo(3, 10, 5),
				actor: 'Karim Haddad',
				action: 'storage.create',
				service: serviceName('photos-produits'),
			},
		],
		ventes: [
			{
				id: 'evt_v2',
				at: minutesAgo(2),
				actor: 'Marc Lefort',
				action: 'db.create',
				service: serviceName('previsions-db'),
			},
			{
				id: 'evt_v1',
				at: daysAgo(2, 9, 30),
				actor: 'Marc Lefort',
				action: 'app.create',
				service: serviceName('export-ventes'),
			},
		],
		prototype: [],
	}
}

interface Options {
	readonly sandbox: Pick<MemorySandbox, 'respond'>
}

export function createMemoryAudit({ sandbox }: Options): AuditPort {
	const entriesByProject = sampleEntries(new Date())

	return {
		recent: (project, signal) =>
			sandbox.respond(
				'audit.recent',
				() => {
					const entries = entriesByProject[project]
					if (!entries) throw new NotFound()
					return entries
				},
				signal,
			),
	}
}
