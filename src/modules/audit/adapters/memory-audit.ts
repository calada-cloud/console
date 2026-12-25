import {
	type MemorySandbox,
	signedInName,
} from '#/modules/sandbox/adapters/memory-sandbox'
import type { MemoryDirectory } from '#/modules/teams/adapters/memory-directory'
import type { ProjectId } from '#/shared/domain/identifiers'
import type {
	AuditFilter,
	AuditFollower,
	AuditPort,
} from '../domain/audit.port'
import {
	type AuditEntry,
	type AuditEvent,
	categoryOf,
	countRefusals,
} from '../domain/audit-entry'
import type { AuditQuery } from '../domain/audit-query'
import {
	type SearchableEntry,
	search,
	searchable,
	summarize,
} from '../domain/audit-search'
import { rangeOf } from '../domain/period'
import { createAuditSamples, type StoredEntry } from './memory-audit-samples'

export interface MemoryAudit extends AuditPort {
	record(project: ProjectId, event: AuditEvent): void
	/** For what is about a team rather than one of its projects. */
	recordTeam(team: string, event: AuditEvent): void
}

interface Options {
	readonly sandbox: Pick<MemorySandbox, 'read' | 'respond'>
	readonly directory: Pick<MemoryDirectory, 'teamOf'>
}

interface IndexedEntry extends StoredEntry {
	readonly searched: SearchableEntry
}

const pageSize = 100
const latestSize = 5
const arrivalDelay = 2_400

const isChange = (entry: AuditEntry) =>
	categoryOf(entry) === 'administration' && entry.outcome === 'allowed'

const indexed = (stored: StoredEntry): IndexedEntry => ({
	...stored,
	searched: searchable(stored.entry),
})

export function createMemoryAudit({
	sandbox,
	directory,
}: Options): MemoryAudit {
	const samples = createAuditSamples(new Date())
	let journal = samples.entries.map(indexed)
	let recorded = 0
	const listeners = new Set<(entry: AuditEntry) => void>()

	const entries = () => journal.map(({ entry }) => entry)
	const matching = ({ query, period }: AuditFilter) =>
		search(
			journal.map(({ searched }) => searched),
			query,
			rangeOf(period, new Date()),
		)
	const add = (stored: StoredEntry) => {
		journal = [indexed(stored), ...journal]
		for (const listener of listeners) listener(stored.entry)
	}
	const newEntry = (team: string, event: AuditEvent): AuditEntry => {
		recorded += 1
		return {
			id: `evt_new_${recorded}`,
			at: new Date(),
			actor: { name: signedInName(sandbox), kind: 'person' },
			team,
			origin: { address: '10.8.0.153', via: 'console' },
			...event,
		}
	}

	const listen = (query: AuditQuery, { onEntry }: AuditFollower) => {
		const listener = (entry: AuditEntry) => {
			for (const kept of search(
				[searchable(entry)],
				query,
				rangeOf('1h', new Date()),
			))
				onEntry(kept)
		}
		listeners.add(listener)
		const arrivals = setInterval(() => {
			for (const stored of samples.arrive()) add(stored)
		}, arrivalDelay)
		return () => {
			clearInterval(arrivals)
			listeners.delete(listener)
		}
	}

	return {
		recent: (project, signal) =>
			sandbox.respond(
				'audit.recent',
				() => {
					directory.teamOf(project)
					return journal
						.filter((candidate) => candidate.project === project)
						.map(({ entry }) => entry)
						.filter(isChange)
						.slice(0, latestSize)
				},
				signal,
			),
		latest: (signal) =>
			sandbox.respond(
				'audit.latest',
				() =>
					entries()
						.filter((entry) => isChange(entry) || entry.outcome !== 'allowed')
						.slice(0, latestSize),
				signal,
			),
		refusals: (signal) =>
			sandbox.respond(
				'audit.refusals',
				() => countRefusals(entries(), rangeOf('24h', new Date()).from),
				signal,
			),
		page: (filter, { after, reach }, signal) =>
			sandbox.respond(
				'audit.page',
				() => {
					const found = matching(filter)
					const start = found.findIndex(({ id }) => id === after) + 1
					const end = Math.max(
						start + pageSize,
						found.findIndex(({ id }) => id === reach) + 1,
					)
					return {
						entries: found.slice(start, end),
						hasMore: end < found.length,
					}
				},
				signal,
			),
		summary: ({ query, period }, signal) =>
			sandbox.respond(
				'audit.summary',
				() =>
					summarize(
						journal.map(({ searched }) => searched),
						query,
						rangeOf(period, new Date()),
					),
				signal,
			),
		every: (filter) => sandbox.respond('audit.every', () => matching(filter)),
		follow: (query, follower) => {
			const link = new AbortController()
			let stopListening = () => {}
			sandbox
				.respond('audit.follow', () => listen(query, follower), link.signal)
				.then(
					(stop) => {
						if (link.signal.aborted) stop()
						else stopListening = stop
					},
					() => {
						if (!link.signal.aborted) follower.onLost()
					},
				)
			return () => {
				link.abort()
				stopListening()
			}
		},
		record: (project, event) =>
			add({ project, entry: newEntry(directory.teamOf(project).name, event) }),
		recordTeam: (team, event) => add({ entry: newEntry(team, event) }),
	}
}
