import { button } from '#/shared/ui/button-styles'
import { useCopy } from '#/shared/ui/use-copy'
import { type AuditEntry, categoryOf, resourceOf } from '../domain/audit-entry'
import {
	type AuditQuery,
	categoryWords,
	hasFilter,
	type QueryFilter,
} from '../domain/audit-query'
import { writeRecord } from '../domain/audit-record'
import { summaryOf } from '../sentences'
import { texts } from '../texts'

interface EntryDetailProps {
	readonly entry: AuditEntry
	readonly query: AuditQuery
	readonly onFilter: (filter: QueryFilter) => void
}

const { detail, filters: filterTexts } = texts.journal

export function EntryDetail({ entry, query, onFilter }: EntryDetailProps) {
	const json = writeRecord(entry)
	const { state, copy } = useCopy(json)
	const { organization, origin } = entry
	const resource = resourceOf(entry)
	const filters: readonly QueryFilter[] = [
		{ field: 'actor', value: entry.actor.name },
		...(resource ? [{ field: 'resource', value: resource } as const] : []),
	]
	const fields = [
		[texts.journal.columns.summary, summaryOf(entry)],
		[detail.outcome, detail.outcomes[entry.outcome]],
		[
			detail.category,
			filterTexts.value('category', categoryWords[categoryOf(entry)]),
		],
		...(organization
			? [[detail.organization, organization.name] as const]
			: []),
		...(entry.team ? [[detail.team, entry.team] as const] : []),
		[detail.actor, detail.actorKind(entry.actor)],
		...(origin ? [[detail.origin, detail.from(origin)] as const] : []),
		[detail.id, entry.id],
	] as const
	const action = button({ intent: 'outline', size: 'small' })

	return (
		<div className="pt-3 pr-3.5 pb-3.5 pl-3.5 sm:pl-[50px]">
			<div className="mb-3 flex flex-wrap gap-2">
				{filters.map((filter) => (
					<button
						key={filter.field}
						type="button"
						onClick={() => onFilter(filter)}
						className={action}
					>
						{hasFilter(query, filter)
							? detail.unfilter(filter.value)
							: detail.filter(filter.value)}
					</button>
				))}
				<button type="button" onClick={copy} className={action}>
					<span aria-live="polite">{detail[state]}</span>
				</button>
			</div>
			<div className="flex flex-wrap gap-x-7 gap-y-3.5">
				<dl className="grid min-w-0 flex-[1_1_260px] grid-cols-[92px_minmax(0,1fr)] content-start gap-x-3 gap-y-1.5">
					{fields.map(([name, value]) => (
						<div key={name} className="contents">
							<dt className="text-muted">{name}</dt>
							<dd className="break-words">{value}</dd>
						</div>
					))}
				</dl>
				<textarea
					readOnly
					aria-label={detail.json}
					value={json}
					className="h-[236px] min-w-0 flex-[1.4_1_320px] resize-none rounded-[8px] border border-border bg-surface px-[13px] py-[11px] font-mono text-[12px] leading-[1.55]"
				/>
			</div>
		</div>
	)
}
