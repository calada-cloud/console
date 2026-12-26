import {
	createColumnHelper,
	tableFeatures,
	useTable,
} from '@tanstack/react-table'
import { useWindowVirtualizer } from '@tanstack/react-virtual'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { formatPreciseTime } from '#/shared/domain/moment'
import {
	type AuditEntry,
	actionOf,
	resourceOf,
	severityOf,
} from '../domain/audit-entry'
import type { AuditQuery, QueryFilter } from '../domain/audit-query'
import { summaryOf } from '../sentences'
import { texts } from '../texts'
import { EntryDetail } from './entry-detail'
import { SeverityMark } from './severity-mark'

const features = tableFeatures({})
const helper = createColumnHelper<typeof features, AuditEntry>()

const { columns: names } = texts.journal

const columns = helper.columns([
	helper.accessor(severityOf, {
		id: 'severity',
		header: () => <span className="sr-only">{names.severity}</span>,
		cell: ({ getValue }) => <SeverityMark severity={getValue()} />,
	}),
	helper.accessor('at', {
		header: names.at,
		cell: ({ getValue }) => (
			<time
				dateTime={getValue().toISOString()}
				className="font-mono text-[12px] text-soft"
			>
				{formatPreciseTime(getValue())}
			</time>
		),
	}),
	helper.accessor(({ actor }) => actor.name, {
		id: 'actor',
		header: names.actor,
		cell: ({ getValue }) => <span className="font-medium">{getValue()}</span>,
	}),
	helper.accessor(summaryOf, { id: 'summary', header: names.summary }),
	helper.accessor(actionOf, {
		id: 'action',
		header: names.action,
		cell: ({ getValue }) => (
			<span className="font-mono text-[12px] text-soft">{getValue()}</span>
		),
	}),
	helper.accessor(resourceOf, {
		id: 'resource',
		header: names.resource,
		cell: ({ getValue }) => <span className="text-soft">{getValue()}</span>,
	}),
])

const widths = [36, 24, 146, 120, undefined, 200, 120]
const columnCount = widths.length

const rowHeight = 31
const openRowHeight = 340
const overscan = 12
/** How many entries are left below when the next ones are asked for. */
const nearEnd = 20

const cell = 'truncate px-[5px] text-left'

interface EntriesTableProps {
	readonly entries: readonly AuditEntry[]
	readonly openEntry: string | undefined
	readonly query: AuditQuery
	readonly canReadMore: boolean
	readonly onOpen: (id: string | undefined) => void
	readonly onFilter: (filter: QueryFilter) => void
	readonly onReadMore: () => void
}

export function EntriesTable({
	entries,
	openEntry,
	query,
	canReadMore,
	onOpen,
	onFilter,
	onReadMore,
}: EntriesTableProps) {
	const table = useTable({
		features,
		columns,
		data: entries,
		getRowId: ({ id }) => id,
	})
	const { rows } = table.getRowModel()

	const element = useRef<HTMLTableElement>(null)
	const [top, setTop] = useState(0)
	const [isPastTop, setIsPastTop] = useState(false)
	useLayoutEffect(() => {
		if (element.current)
			setTop(
				Math.round(
					element.current.getBoundingClientRect().top + window.scrollY,
				),
			)
	})

	const virtualizer = useWindowVirtualizer({
		count: rows.length,
		getItemKey: (index) => rows[index]?.id ?? index,
		estimateSize: (index) =>
			rows[index]?.id === openEntry ? rowHeight + openRowHeight : rowHeight,
		overscan,
		scrollMargin: top,
		// What one reads stays in place while entries arrive above it.
		anchorTo: isPastTop ? 'end' : 'start',
		onChange: ({ scrollOffset, options }) =>
			setIsPastTop((scrollOffset ?? 0) > options.scrollMargin),
	})
	const visible = virtualizer.getVirtualItems()
	const first = visible[0]
	const last = visible.at(-1)

	const linkedIndex = useRef(rows.findIndex(({ id }) => id === openEntry))
	useEffect(() => {
		if (linkedIndex.current >= 0)
			virtualizer.scrollToIndex(linkedIndex.current, { align: 'auto' })
	}, [virtualizer])

	const lastIndex = last?.index ?? -1
	useEffect(() => {
		if (canReadMore && lastIndex >= rows.length - nearEnd) onReadMore()
	}, [canReadMore, lastIndex, rows.length, onReadMore])

	return (
		<div className="@container overflow-x-auto">
			<table
				ref={element}
				aria-rowcount={rows.length + 1}
				className="w-full min-w-[852px] table-fixed [overflow-anchor:none]"
			>
				<thead className="border-border border-b bg-rail text-[12px] text-muted">
					{table.getHeaderGroups().map((group) => (
						<tr key={group.id} aria-rowindex={1}>
							<th
								scope="col"
								style={{ width: widths[0] }}
								className={`${cell} py-2`}
							>
								<span className="sr-only">{names.details}</span>
							</th>
							{group.headers.map((header, index) => (
								<th
									key={header.id}
									scope="col"
									style={{ width: widths[index + 1] }}
									className={`${cell} py-2 font-medium`}
								>
									<table.FlexRender header={header} />
								</th>
							))}
						</tr>
					))}
				</thead>
				<Spacer height={first ? first.start - top : 0} />
				{visible.map(({ index, key }) => {
					const row = rows[index]
					if (!row) return null
					const entry = row.original
					const isOpen = entry.id === openEntry
					const Chevron = isOpen ? ChevronDown : ChevronRight
					return (
						<tbody
							key={key}
							data-index={index}
							ref={virtualizer.measureElement}
							className="border-hairline border-b"
						>
							<tr
								aria-rowindex={index + 2}
								className={`relative h-[31px] hover:bg-tile ${isOpen ? 'bg-tile' : ''}`}
							>
								<td className={cell}>
									<button
										type="button"
										aria-expanded={isOpen}
										aria-label={texts.journal.open(
											summaryOf(entry),
											entry.actor.name,
										)}
										onClick={() => onOpen(isOpen ? undefined : entry.id)}
										className="flex w-full cursor-pointer justify-center text-muted outline-none after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:outline-primary focus-visible:after:-outline-offset-2"
									>
										<Chevron size={13} strokeWidth={2.5} aria-hidden />
									</button>
								</td>
								{row.getAllCells().map((rowCell) => (
									<td key={rowCell.id} className={cell}>
										<table.FlexRender cell={rowCell} />
									</td>
								))}
							</tr>
							{isOpen && (
								<tr>
									<td
										colSpan={columnCount}
										className="border-border border-t bg-rail p-0"
									>
										<div className="sticky left-0 w-[100cqw]">
											<EntryDetail
												entry={entry}
												query={query}
												onFilter={onFilter}
											/>
										</div>
									</td>
								</tr>
							)}
						</tbody>
					)
				})}
				<Spacer
					height={last ? virtualizer.getTotalSize() + top - last.end : 0}
				/>
			</table>
		</div>
	)
}

/** Stands for the rows out of the screen. */
function Spacer({ height }: { readonly height: number }) {
	if (height <= 0) return null
	return (
		<tbody aria-hidden>
			<tr>
				<td colSpan={columnCount} className="p-0" style={{ height }} />
			</tr>
		</tbody>
	)
}
