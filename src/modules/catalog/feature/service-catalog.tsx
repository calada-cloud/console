import type { ProjectId } from '#/shared/domain/identifiers'
import { Loadable } from '#/shared/ui/loadable'
import { Page } from '#/shared/ui/page'
import { PageHeader } from '#/shared/ui/page-header'
import { SearchField } from '#/shared/ui/search-field'
import { Section } from '#/shared/ui/section'
import {
	type CatalogEntry,
	type Category,
	isAvailable,
} from '../domain/catalog'
import { searchCatalog, searchWords } from '../domain/catalog-search'
import { useCatalog } from '../hooks/use-catalog'
import { texts } from '../texts'
import { CatalogSkeleton } from '../ui/catalog-skeleton'
import { CategoryFilter } from '../ui/category-filter'
import { ServiceEntries } from '../ui/service-entries'
import { ServiceTiles } from '../ui/service-tiles'

export interface CatalogFilter {
	readonly query: string
	readonly category: Category | undefined
}

interface ServiceCatalogProps {
	readonly project: ProjectId
	readonly filter: CatalogFilter
	readonly onFilter: (filter: CatalogFilter) => void
}

export function ServiceCatalog({
	project,
	filter,
	onFilter,
}: ServiceCatalogProps) {
	const catalog = useCatalog()

	return (
		<Page>
			<PageHeader
				title={texts.catalog.title}
				description={texts.catalog.description}
			/>
			<div className="-mt-3 flex flex-col gap-3">
				<SearchField
					texts={texts.search}
					query={filter.query}
					onSearch={(query) => onFilter({ query, category: undefined })}
				/>
				<Loadable
					source={catalog}
					texts={texts.catalog}
					skeleton={<CatalogSkeleton />}
				>
					{(entries) => (
						<CatalogResults
							project={project}
							entries={entries}
							filter={filter}
							onFilter={onFilter}
						/>
					)}
				</Loadable>
			</div>
		</Page>
	)
}

interface CatalogResultsProps extends ServiceCatalogProps {
	readonly entries: readonly CatalogEntry[]
}

function CatalogResults({
	project,
	entries,
	filter: { query, category },
	onFilter,
}: CatalogResultsProps) {
	const found = searchCatalog(entries, query, texts.categories)
	const shown = found.filter(
		(entry) => category === undefined || entry.category === category,
	)
	const searching = searchWords(query).length > 0
	const filtered = searching || category !== undefined

	return (
		<>
			<CategoryFilter
				entries={found}
				selected={category}
				onSelect={(selected) => onFilter({ query, category: selected })}
			/>
			<span role="status" className="sr-only">
				{filtered && texts.catalog.resultCount(shown.length)}
			</span>
			<div className="mt-3 flex flex-col gap-6">
				{!filtered && (
					<Section title={texts.catalog.available}>
						<ServiceTiles
							project={project}
							entries={entries.filter(isAvailable)}
						/>
					</Section>
				)}
				<Section
					title={titleOf(searching, category)}
					hint={String(shown.length)}
				>
					{shown.length > 0 ? (
						<ServiceEntries project={project} entries={shown} />
					) : (
						<p className="rounded-[11px] bg-tile p-6 text-[14px] text-soft leading-[1.55]">
							{texts.catalog.empty}
						</p>
					)}
				</Section>
			</div>
		</>
	)
}

function titleOf(searching: boolean, category: Category | undefined): string {
	if (searching) return texts.catalog.results
	return category ? texts.categories[category] : texts.catalog.all
}
