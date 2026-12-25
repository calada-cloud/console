import { SlidersHorizontal } from 'lucide-react'
import { useId } from 'react'
import { button } from '#/shared/ui/button-styles'
import { Loadable, type Loading } from '#/shared/ui/loadable'
import { Skeleton } from '#/shared/ui/skeleton'
import type { QueryFilter } from '../domain/audit-query'
import type { AuditSummary, Facet } from '../domain/audit-search'
import { texts } from '../texts'

interface FilterPanelProps {
	readonly summary: Loading<AuditSummary>
	/** Of no use when there is only one organization to see. */
	readonly hidesOrganizations: boolean
	readonly activeCount: number
	/** On a narrow screen only, a wide one always shows the filters. */
	readonly expanded: boolean
	readonly onExpand: (expanded: boolean) => void
	readonly onToggle: (filter: QueryFilter) => void
}

export function FilterPanel({
	summary,
	hidesOrganizations,
	activeCount,
	expanded,
	onExpand,
	onToggle,
}: FilterPanelProps) {
	const panelId = useId()
	return (
		<aside aria-label={texts.journal.filters.title} className="min-w-0">
			<button
				type="button"
				aria-expanded={expanded}
				aria-controls={panelId}
				onClick={() => onExpand(!expanded)}
				className={`${button({ intent: 'outline' })} lg:hidden`}
			>
				<SlidersHorizontal size={15} aria-hidden />
				{texts.journal.filters.toggle(activeCount)}
			</button>
			<div
				id={panelId}
				className={`squircle rounded-[11px] border border-border bg-surface px-1.5 pt-1 pb-2 max-lg:mt-3 lg:block [&>[role=alert]]:p-2 ${expanded ? '' : 'hidden'}`}
			>
				<Loadable
					source={summary}
					texts={texts.journal.filters}
					skeleton={<Skeleton className="m-2 h-[640px]" />}
				>
					{({ facets }) => (
						<div className="gap-x-3 max-lg:grid max-lg:grid-cols-[repeat(auto-fill,minmax(220px,1fr))]">
							{facets
								.filter(
									({ field }) =>
										!(hidesOrganizations && field === 'organization'),
								)
								.map((facet) => (
									<FacetGroup
										key={facet.field}
										facet={facet}
										onToggle={onToggle}
									/>
								))}
						</div>
					)}
				</Loadable>
			</div>
		</aside>
	)
}

interface FacetGroupProps {
	readonly facet: Facet
	readonly onToggle: (filter: QueryFilter) => void
}

function FacetGroup({ facet: { field, values }, onToggle }: FacetGroupProps) {
	if (values.length === 0) return null
	return (
		<fieldset className="min-w-0 pt-2">
			<legend className="float-left w-full px-2 pb-1 font-semibold text-[12px] text-muted">
				{texts.journal.filters.fields[field]}
			</legend>
			{values.map(({ value, count, selected }) => (
				<label
					key={value}
					className="clear-both flex min-h-[27px] cursor-pointer items-center gap-2 rounded-[6px] px-2 hover:bg-secondary has-checked:bg-primary-soft"
				>
					<input
						type="checkbox"
						checked={selected}
						onChange={() => onToggle({ field, value })}
						className="peer size-[13px] flex-none cursor-pointer accent-primary"
					/>
					<span className="min-w-0 flex-1 truncate">
						{texts.journal.filters.value(field, value)}
					</span>
					<span className="text-[12px] text-muted tabular-nums peer-checked:text-soft">
						{texts.journal.count(count)}
					</span>
				</label>
			))}
		</fieldset>
	)
}
