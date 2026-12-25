import type { AuditEntry } from './audit-entry'

/** An entry that arrived live may also be in a page read since. */
export function withArrivals(
	arrivals: readonly AuditEntry[],
	read: readonly AuditEntry[],
): readonly AuditEntry[] {
	if (arrivals.length === 0) return read
	const known = new Set(read.map(({ id }) => id))
	return [...arrivals.filter(({ id }) => !known.has(id)), ...read]
}
