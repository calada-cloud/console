import { useMemo, useState } from 'react'
import type { Organization } from '#/modules/organizations/domain/organization'
import { formatFileDay } from '#/shared/domain/moment'
import { button } from '#/shared/ui/button-styles'
import { Loadable } from '#/shared/ui/loadable'
import { Page } from '#/shared/ui/page'
import { PageHeader } from '#/shared/ui/page-header'
import { saveFile } from '#/shared/ui/save-file'
import { SearchField } from '#/shared/ui/search-field'
import { SegmentedControl } from '#/shared/ui/segmented-control'
import type { AuditFilter } from '../domain/audit.port'
import { type QueryFilter, toggleFilter } from '../domain/audit-query'
import { recordOf } from '../domain/audit-record'
import { defaultPeriod, periods } from '../domain/period'
import {
	useAuditEntries,
	useAuditSummary,
	useExport,
	useLiveEntries,
} from '../hooks/use-journal'
import { texts } from '../texts'
import { EntriesSkeleton } from '../ui/entries-skeleton'
import { EntriesTable } from '../ui/entries-table'
import { FilterPanel } from '../ui/filter-panel'
import { Timeline } from '../ui/timeline'
import { filterOf, type JournalSearch, writtenPeriod } from './journal-search'

interface JournalProps {
	readonly search: JournalSearch
	/** Its entries only, or those of the whole platform. */
	readonly organization?: Organization
	readonly onSearch: (update: (search: JournalSearch) => JournalSearch) => void
}

export function Journal({ search, organization, onSearch }: JournalProps) {
	const { query = '', period = defaultPeriod, entry: openEntry } = search
	const organizationId = organization?.id
	const filter = useMemo(
		() => filterOf({ query, period }, organizationId),
		[query, period, organizationId],
	)
	const toggle = (toggled: QueryFilter) =>
		onSearch(({ query = '' }) => ({
			query: toggleFilter(query, toggled) || undefined,
		}))
	const [showsFilters, setShowsFilters] = useState(false)
	const summary = useAuditSummary(filter)
	const live = useLiveEntries(filter)
	const entries = useAuditEntries(filter, openEntry, live.entries)

	return (
		<Page density="wide">
			<PageHeader
				title={texts.journal.title}
				description={
					organization && texts.journal.ofOrganization(organization.name)
				}
				action={
					<div className="flex flex-wrap gap-2">
						<LiveToggle pressed={live.state === 'on'} onToggle={live.toggle} />
						<ExportButton filter={filter} />
					</div>
				}
			/>
			{live.state === 'lost' && (
				<p role="alert" className="text-danger-ink">
					{texts.journal.liveLost}
				</p>
			)}
			<div className="flex flex-wrap items-center gap-2">
				<div className="min-w-0 flex-[1_1_380px]">
					<SearchField
						density="dense"
						texts={texts.journal.query}
						query={query}
						onSearch={(typed) =>
							onSearch(() => ({ query: typed || undefined }))
						}
					/>
				</div>
				<SegmentedControl
					name="period"
					label={texts.journal.period}
					hideLabel
					value={period}
					options={periods.map((value) => ({
						value,
						label: texts.journal.periods[value],
					}))}
					onChange={(chosen) =>
						onSearch(() => ({ period: writtenPeriod(chosen) }))
					}
				/>
			</div>
			<Timeline summary={summary} live={live.state === 'on'} />
			<div className="grid items-start gap-3 lg:grid-cols-[260px_minmax(0,1fr)]">
				<FilterPanel
					summary={summary}
					hidesOrganizations={organization !== undefined}
					activeCount={filter.query.filters.length}
					expanded={showsFilters}
					onExpand={setShowsFilters}
					onToggle={toggle}
				/>
				<section
					aria-label={texts.journal.title}
					aria-busy={entries.isPlaceholderData}
					className={`squircle min-w-0 overflow-hidden rounded-[11px] border border-border bg-surface transition-opacity [&>[role=alert]]:p-3.5 ${entries.isPlaceholderData ? 'opacity-60' : ''}`}
				>
					<Loadable
						source={entries}
						texts={texts.journal.entries}
						skeleton={<EntriesSkeleton />}
					>
						{(loaded) => (
							<>
								{openEntry && loaded.every(({ id }) => id !== openEntry) && (
									<p
										role="status"
										className="border-border border-b px-3.5 py-2.5 text-muted"
									>
										{texts.journal.entries.missing(openEntry)}
									</p>
								)}
								{loaded.length === 0 ? (
									<p className="px-5 py-9 text-center text-[14px] text-muted">
										{texts.journal.entries.empty}
									</p>
								) : (
									<EntriesTable
										entries={loaded}
										openEntry={openEntry}
										query={filter.query}
										canReadMore={
											entries.hasNextPage &&
											!entries.isFetching &&
											!entries.isFetchNextPageError
										}
										onOpen={(entry) => onSearch(() => ({ entry }))}
										onFilter={toggle}
										onReadMore={entries.fetchNextPage}
									/>
								)}
								<div className="flex min-h-[46px] flex-wrap items-center justify-between gap-3 px-3 py-2 text-muted">
									<span className="tabular-nums">
										{texts.journal.entries.shown(
											loaded.length,
											Math.max(summary.data?.total ?? 0, loaded.length),
										)}
									</span>
									{entries.isFetchNextPageError && (
										<span role="alert" className="text-danger-ink">
											{texts.journal.entries.moreFailed}
										</span>
									)}
									{entries.hasNextPage && (
										<button
											type="button"
											disabled={entries.isFetching}
											onClick={() => entries.fetchNextPage()}
											className={button({ intent: 'secondary', size: 'small' })}
										>
											{texts.journal.entries.more}
										</button>
									)}
								</div>
							</>
						)}
					</Loadable>
				</section>
			</div>
		</Page>
	)
}

function LiveToggle({
	pressed,
	onToggle,
}: {
	readonly pressed: boolean
	readonly onToggle: () => void
}) {
	return (
		<button
			type="button"
			aria-pressed={pressed}
			onClick={onToggle}
			className={button({ intent: 'outline' })}
		>
			<span
				aria-hidden
				className={`size-[7px] rounded-full ${pressed ? 'bg-primary motion-safe:animate-pulse' : 'bg-faint'}`}
			/>
			{texts.journal.live}
		</button>
	)
}

function ExportButton({ filter }: { readonly filter: AuditFilter }) {
	const { mutate, isPending, isError } = useExport()
	return (
		<>
			<button
				type="button"
				disabled={isPending}
				onClick={() =>
					mutate(filter, {
						onSuccess: (entries) =>
							saveFile(
								texts.journal.fileName(formatFileDay(new Date())),
								'application/json',
								JSON.stringify(entries.map(recordOf), null, 2),
							),
					})
				}
				className={button({ intent: 'outline' })}
			>
				{isPending ? texts.journal.exporting : texts.journal.export}
			</button>
			{isError && (
				<p role="alert" className="w-full text-danger-ink">
					{texts.journal.exportFailed}
				</p>
			)}
		</>
	)
}
