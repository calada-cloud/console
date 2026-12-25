import { Link } from '@tanstack/react-router'
import { formatMoment } from '#/shared/domain/moment'
import { Card, cardLink } from '#/shared/ui/card'
import { Loadable, type Loading } from '#/shared/ui/loadable'
import { Skeleton } from '#/shared/ui/skeleton'
import type { AuditEntry } from '../domain/audit-entry'
import { sentenceOf } from '../sentences'
import { texts } from '../texts'

interface LatestActivityProps {
	readonly entries: Loading<readonly AuditEntry[]>
	readonly now: Date
}

const shown = 4

export function LatestActivity({ entries, now }: LatestActivityProps) {
	return (
		<Card
			title={texts.latest.title}
			aside={
				<Link to="/infra/audit" className={cardLink}>
					{texts.latest.openJournal}
				</Link>
			}
		>
			<Loadable
				source={entries}
				texts={texts}
				skeleton={<Skeleton className="mx-3.5 mb-3.5 h-[180px]" />}
			>
				{(loaded) =>
					loaded.length === 0 ? (
						<p className="border-hairline border-t px-3.5 py-2.5 text-muted">
							{texts.latest.empty}
						</p>
					) : (
						<ul>
							{loaded.slice(0, shown).map((entry) => {
								const { subject, rest } = sentenceOf(entry)
								return (
									<li
										key={entry.id}
										className="flex justify-between gap-3 border-hairline border-t px-3.5 py-2"
									>
										<span className="min-w-0 break-words">
											<strong className="font-medium">{subject}</strong> {rest}
										</span>
										<time
											dateTime={entry.at.toISOString()}
											className="flex-none text-muted tabular-nums"
										>
											{formatMoment(entry.at, now)}
										</time>
									</li>
								)
							})}
						</ul>
					)
				}
			</Loadable>
		</Card>
	)
}
