import { describe, expect, it, vi } from 'vitest'
import { NotFound } from '#/shared/domain/errors'
import { type ProjectId, projectId } from '#/shared/domain/identifiers'
import type { AuditFilter, AuditPort } from '../domain/audit.port'
import {
	type AuditEntry,
	countRefusals,
	severityOf,
} from '../domain/audit-entry'
import { parseQuery } from '../domain/audit-query'
import { facetFields } from '../domain/audit-search'
import type { Period } from '../domain/period'

const newestFirst = (entries: readonly AuditEntry[]) =>
	entries.toSorted((a, b) => b.at.getTime() - a.at.getTime())

const filterOf = (query: string, period: Period = '7d'): AuditFilter => ({
	query: parseQuery(query),
	period,
})

export function describeAuditPort(
	adapter: string,
	createFixture: () => {
		readonly port: AuditPort
		readonly project: ProjectId
		/** Does something that leaves an entry. */
		readonly act: () => Promise<unknown>
	},
): void {
	describe(`AuditPort: ${adapter}`, () => {
		it('lists the last changes of a project, newest first', async () => {
			const { port, project } = createFixture()

			const entries = await port.recent(project)

			expect(entries.length).toBeGreaterThan(1)
			expect(entries).toEqual(newestFirst(entries))
			expect(entries.every(({ outcome }) => outcome === 'allowed')).toBe(true)
		})

		it('refuses an unknown project', async () => {
			await expect(
				createFixture().port.recent(projectId('unknown')),
			).rejects.toThrow(NotFound)
		})

		it('lists the last changes of the platform with what went wrong', async () => {
			const latest = await createFixture().port.latest()

			expect(latest).toEqual(newestFirst(latest))
			expect(latest.some(({ outcome }) => outcome !== 'allowed')).toBe(true)
		})

		it('counts what was refused during the last day', async () => {
			const { port } = createFixture()

			expect(await port.refusals()).toEqual(
				countRefusals(await port.every(filterOf('', '24h')), new Date(0)),
			)
		})

		it('gives every entry, page after page', async () => {
			const { port } = createFixture()
			const every = await port.every(filterOf(''))
			const read: AuditEntry[] = []

			for (let hasMore = true; hasMore; ) {
				const page = await port.page(filterOf(''), { after: read.at(-1)?.id })
				expect(page.entries.length).toBeGreaterThan(0)
				read.push(...page.entries)
				hasMore = page.hasMore
			}

			expect(read).toEqual(every)
			expect(every).toEqual(newestFirst(every))
		})

		it('goes down to an entry in the first page', async () => {
			const { port } = createFixture()
			const last = (await port.every(filterOf(''))).at(-1)

			const page = await port.page(filterOf(''), { reach: last?.id })

			expect(page.entries.at(-1)).toEqual(last)
			expect(page.hasMore).toBe(false)
		})

		it('keeps what the query describes, and sums it up', async () => {
			const { port } = createFixture()
			const filter = filterOf('gravite:attention')

			const kept = await port.every(filter)
			const summary = await port.summary(filter)

			expect(kept.length).toBeGreaterThan(0)
			expect(new Set(kept.map(severityOf))).toEqual(new Set(['attention']))
			expect(summary.total).toBe(kept.length)
		})

		it('keeps to one organization, live as well', async () => {
			const { port, act } = createFixture()
			const every = await port.every(filterOf(''))
			const ids = [
				...new Set(
					every.flatMap(({ organization }) =>
						organization ? [organization.id] : [],
					),
				),
			]
			const [acting, other] = ids
			if (!acting || !other) throw new Error('Two organizations are needed')
			const filter = { ...filterOf(''), organization: other }

			const kept = await port.every(filter)
			expect(kept.length).toBeGreaterThan(0)
			expect(kept).toEqual(
				every.filter(({ organization }) => organization?.id === other),
			)
			expect((await port.summary(filter)).total).toBe(kept.length)
			expect((await port.page(filter, {})).entries[0]).toEqual(kept[0])

			const told = new Set<string>()
			const stops = ids.map((organization) =>
				port.follow(
					{ query: parseQuery(''), organization },
					{
						onEntry: (entry) => {
							expect(entry.organization?.id).toBe(organization)
							told.add(organization)
						},
						onLost: vi.fn(),
					},
				),
			)
			await vi.waitFor(async () => {
				await act()
				expect(told.size).toBeGreaterThan(0)
			})
			for (const stop of stops) stop()
		})

		it('tells the new entries the query keeps, until it is stopped', async () => {
			const { port, act } = createFixture()
			const all = vi.fn()
			const errors = vi.fn()
			const onLost = vi.fn()

			const stop = port.follow(
				{ query: parseQuery('') },
				{ onEntry: all, onLost },
			)
			const stopErrors = port.follow(
				{ query: parseQuery('gravite:erreur') },
				{ onEntry: errors, onLost },
			)
			await vi.waitFor(async () => {
				await act()
				expect(all).toHaveBeenCalled()
			})
			stop()
			all.mockClear()
			await act()

			expect(all).not.toHaveBeenCalled()
			expect(errors).not.toHaveBeenCalled()
			expect(onLost).not.toHaveBeenCalled()
			stopErrors()
		})

		it('offers a facet only for what it can filter on', async () => {
			const { port } = createFixture()

			const { facets } = await port.summary(filterOf(''))

			expect(facets.map(({ field }) => field)).toEqual(
				facetFields.filter((field) => port.filterable.includes(field)),
			)
		})
	})
}
