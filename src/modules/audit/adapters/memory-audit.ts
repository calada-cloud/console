import {
	type MemorySandbox,
	signedInName,
} from '#/modules/sandbox/adapters/memory-sandbox'
import type { MemoryDirectory } from '#/modules/teams/adapters/memory-directory'
import {
	type ProjectId,
	projectId,
	serviceName,
} from '#/shared/domain/identifiers'
import { parseBytes } from '#/shared/domain/resources'
import type { AuditPort } from '../domain/audit.port'
import {
	type AccessGranted,
	type AccessRevoked,
	type AuditEntry,
	countRefusals,
	isRefusal,
	type MaximumExceeded,
	type MemberAdded,
	type ServiceChanged,
	type TeamChanged,
} from '../domain/audit-entry'

interface StoredEntry {
	readonly entry: AuditEntry
	/** Missing when the entry is about the platform or a team. */
	readonly project?: ProjectId
}

function sampleEntries(now: Date): readonly StoredEntry[] {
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
	const boutique = projectId('boutique')
	const ventes = projectId('ventes')

	return [
		{
			project: ventes,
			entry: {
				id: 'evt_v2',
				at: minutesAgo(2),
				actor: 'Marc Lefort',
				action: 'db.create',
				service: serviceName('previsions-db'),
			},
		},
		{
			project: boutique,
			entry: {
				id: 'evt_b3',
				at: minutesAgo(12),
				actor: 'Léa Martin',
				action: 'app.deploy',
				service: serviceName('boutique-web'),
			},
		},
		{
			project: boutique,
			entry: {
				id: 'evt_r2',
				at: minutesAgo(167),
				actor: 'export-ventes',
				action: 'access.refused',
				service: serviceName('boutique-db'),
				role: 'write',
			},
		},
		{
			project: boutique,
			entry: {
				id: 'evt_r1',
				at: minutesAgo(270),
				actor: 'Tom Nguyen',
				action: 'limit.exceeded',
				serviceKind: 'db',
				maximum: { resource: 'memory', amount: parseBytes('16Gi') },
			},
		},
		{
			project: boutique,
			entry: {
				id: 'evt_b2',
				at: daysAgo(1, 17, 42),
				actor: 'Karim Haddad',
				action: 'access.grant',
				service: serviceName('boutique-db'),
				beneficiary: 'boutique-api',
				role: 'write',
			},
		},
		{
			project: ventes,
			entry: {
				id: 'evt_v1',
				at: daysAgo(2, 9, 30),
				actor: 'Marc Lefort',
				action: 'app.create',
				service: serviceName('export-ventes'),
			},
		},
		{
			project: boutique,
			entry: {
				id: 'evt_b1',
				at: daysAgo(3, 10, 5),
				actor: 'Karim Haddad',
				action: 'storage.create',
				service: serviceName('photos-produits'),
			},
		},
		{
			entry: {
				id: 'evt_t2',
				at: daysAgo(6, 11, 20),
				actor: 'Samira Benali',
				action: 'quota.update',
				team: 'Données',
			},
		},
		{
			entry: {
				id: 'evt_t1',
				at: daysAgo(20, 15, 10),
				actor: 'Samira Benali',
				action: 'team.create',
				team: 'Recherche',
			},
		},
	]
}

type ServiceChange =
	| Pick<ServiceChanged, 'action' | 'service'>
	| Pick<AccessGranted, 'action' | 'service' | 'beneficiary' | 'role'>
	| Pick<AccessRevoked, 'action' | 'service' | 'beneficiary'>
	| Pick<MaximumExceeded, 'action' | 'serviceKind' | 'maximum'>

export interface MemoryAudit extends AuditPort {
	record(project: ProjectId, change: ServiceChange): void
	recordTeam(change: Pick<TeamChanged, 'action' | 'team'>): void
	recordMember(change: Pick<MemberAdded, 'action' | 'team' | 'member'>): void
}

interface Options {
	readonly sandbox: Pick<MemorySandbox, 'read' | 'respond'>
	readonly directory: Pick<MemoryDirectory, 'teamOf'>
}

const day = 24 * 60 * 60_000

export function createMemoryAudit({
	sandbox,
	directory,
}: Options): MemoryAudit {
	let stored = sampleEntries(new Date())
	const signature = () => ({
		id: `evt_new_${stored.length}`,
		at: new Date(),
		actor: signedInName(sandbox),
	})
	const entries = () => stored.map(({ entry }) => entry)

	return {
		recent: (project, signal) =>
			sandbox.respond(
				'audit.recent',
				() => {
					directory.teamOf(project)
					return stored
						.filter((candidate) => candidate.project === project)
						.map(({ entry }) => entry)
						.filter((entry) => !isRefusal(entry))
				},
				signal,
			),
		latest: (signal) => sandbox.respond('audit.latest', entries, signal),
		refusals: (signal) =>
			sandbox.respond(
				'audit.refusals',
				() => countRefusals(entries(), new Date(Date.now() - day)),
				signal,
			),
		record: (project, change) => {
			stored = [{ project, entry: { ...signature(), ...change } }, ...stored]
		},
		recordTeam: (change) => {
			stored = [{ entry: { ...signature(), ...change } }, ...stored]
		},
		recordMember: (change) => {
			stored = [{ entry: { ...signature(), ...change } }, ...stored]
		},
	}
}
