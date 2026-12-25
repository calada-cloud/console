import { formatDayAndTime } from '#/shared/domain/moment'
import { Loadable, type Loading } from '#/shared/ui/loadable'
import { Skeleton } from '#/shared/ui/skeleton'
import { severities } from '../domain/audit-entry'
import type { AuditSummary, SeverityCount } from '../domain/audit-search'
import { texts } from '../texts'

const inks = {
	info: 'bg-info',
	attention: 'bg-attention',
	error: 'bg-danger',
} as const

const ticks = [0, 1, 2, 3, 4]

const totalOf = ({ info, attention, error }: SeverityCount) =>
	info + attention + error

interface TimelineProps {
	readonly summary: Loading<AuditSummary>
	/** Someone watches the entries arrive: reading each new total aloud would never stop. */
	readonly live: boolean
}

export function Timeline({ summary, live }: TimelineProps) {
	return (
		<div className="squircle rounded-[11px] border border-border bg-surface px-3.5 pt-[11px] pb-[9px]">
			<Loadable
				source={summary}
				texts={texts.journal.summary}
				skeleton={<Skeleton className="h-[95px]" />}
			>
				{(loaded) => <LoadedTimeline summary={loaded} live={live} />}
			</Loadable>
		</div>
	)
}

function LoadedTimeline({
	summary: { from, to, total, severities: counts, timeline },
	live,
}: {
	readonly summary: AuditSummary
	readonly live: boolean
}) {
	const highest = Math.max(1, ...timeline.map(totalOf))
	const at = (share: number) =>
		formatDayAndTime(
			new Date(from.getTime() + share * (to.getTime() - from.getTime())),
		)

	return (
		<>
			<div className="flex flex-wrap justify-between gap-x-4 gap-y-1 tabular-nums">
				<p aria-live={live ? 'off' : 'polite'} className="font-semibold">
					{texts.journal.total(total)}
				</p>
				<ul className="flex gap-3.5 text-muted">
					{severities.map((severity) => (
						<li key={severity} className="flex items-center gap-[5px]">
							<span
								aria-hidden
								className={`size-2 rounded-[2px] ${inks[severity]}`}
							/>
							{texts.journal.severities[severity]}{' '}
							{texts.journal.count(counts[severity])}
						</li>
					))}
				</ul>
			</div>
			<div
				role="img"
				aria-label={texts.journal.timeline(
					total,
					counts.attention,
					counts.error,
				)}
				className="mt-[9px] flex h-12 items-end gap-0.5 border-border-strong border-b"
			>
				{timeline.map((part, index) => {
					const start = at(index / timeline.length)
					return (
						<div
							key={start}
							title={texts.journal.timelinePart(start, totalOf(part))}
							className="flex h-full min-w-0 flex-1 flex-col-reverse"
						>
							{severities.map((severity) => (
								<div
									key={severity}
									className={inks[severity]}
									style={{ height: `${(part[severity] / highest) * 100}%` }}
								/>
							))}
						</div>
					)
				})}
			</div>
			<div className="mt-[5px] flex justify-between text-[12px] text-muted tabular-nums">
				{ticks.map((tick) => (
					<span
						key={tick}
						className={tick % 2 === 1 ? 'max-sm:hidden' : undefined}
					>
						{at(tick / 4)}
					</span>
				))}
			</div>
		</>
	)
}
