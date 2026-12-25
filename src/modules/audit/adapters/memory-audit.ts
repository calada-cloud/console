import type { MemorySandbox } from '#/modules/sandbox/adapters/memory-sandbox'
import { NotFound } from '#/shared/domain/errors'
import { type ProjectId, serviceName } from '#/shared/domain/identifiers'
import type { AuditPort } from '../domain/audit.port'
import type { AuditEntry, ServiceChanged } from '../domain/audit-entry'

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

export interface MemoryAudit extends AuditPort {
	record(
		project: ProjectId,
		change: Pick<ServiceChanged, 'action' | 'service'>,
	): void
}

interface Options {
	readonly sandbox: Pick<MemorySandbox, 'read' | 'respond'>
}

export function createMemoryAudit({ sandbox }: Options): MemoryAudit {
	const entriesByProject = { ...sampleEntries(new Date()) }

	const recent = (project: ProjectId) => {
		const entries = entriesByProject[project]
		if (!entries) throw new NotFound()
		return entries
	}

	return {
		recent: (project, signal) =>
			sandbox.respond('audit.recent', () => recent(project), signal),
		record: (project, change) => {
			const { accounts, accountId } = sandbox.read()
			const actor = accounts.find(({ id }) => id === accountId)?.name
			if (!actor) throw new NotFound()
			const entries = recent(project)
			entriesByProject[project] = [
				{ ...change, id: `evt_new_${entries.length}`, at: new Date(), actor },
				...entries,
			]
		},
	}
}
