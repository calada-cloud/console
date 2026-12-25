import { formatMoment } from '#/shared/domain/moment'
import { Loadable, type Loading } from '#/shared/ui/loadable'
import { Section } from '#/shared/ui/section'
import { Skeleton } from '#/shared/ui/skeleton'
import type { AuditEntry } from '../domain/audit-entry'
import { sentenceOf } from '../sentences'
import { texts } from '../texts'

interface RecentActivityProps {
	readonly entries: Loading<readonly AuditEntry[]>
	readonly now: Date
}

export function RecentActivity({ entries, now }: RecentActivityProps) {
	return (
		<Section {...texts.section}>
			<Loadable
				source={entries}
				texts={texts}
				skeleton={
					<div className="flex flex-col gap-2">
						<Skeleton className="h-[34px]" />
						<Skeleton className="h-[34px]" />
						<Skeleton className="h-[34px]" />
					</div>
				}
			>
				{(loaded) =>
					loaded.length === 0 ? (
						<p className="text-[14px] text-muted">{texts.empty}</p>
					) : (
						<ul className="border-border border-t">
							{loaded.map((entry) => (
								<li
									key={entry.id}
									className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-border border-b py-2.5 text-[14px]"
								>
									<span className="min-w-0 flex-[1_1_320px]">
										<EntrySentence entry={entry} />
									</span>
									<time
										dateTime={entry.at.toISOString()}
										className="text-[13px] text-muted"
									>
										{formatMoment(entry.at, now)}
									</time>
								</li>
							))}
						</ul>
					)
				}
			</Loadable>
		</Section>
	)
}

function EntrySentence({ entry }: { readonly entry: AuditEntry }) {
	const { subject, rest } = sentenceOf(entry)
	return `${subject} ${rest}`
}
