import { createFileRoute } from '@tanstack/react-router'
import { parseQuery, toggleFilter } from '#/modules/audit/domain/audit-query'
import {
	defaultPeriod,
	type Period,
	parsePeriod,
} from '#/modules/audit/domain/period'
import { Journal } from '#/modules/audit/feature/journal'
import { auditQueries } from '#/modules/audit/hooks/audit-queries'

interface JournalSearch {
	readonly query?: string | undefined
	readonly period?: Period | undefined
	readonly entry?: string | undefined
}

const textOf = (value: unknown) =>
	typeof value === 'string' && value !== '' ? value : undefined

const periodOf = (period: Period) =>
	period === defaultPeriod ? undefined : period

function readSearch({
	query,
	period,
	entry,
}: Record<string, unknown>): JournalSearch {
	return {
		query: textOf(query),
		period: periodOf(parsePeriod(period) ?? defaultPeriod),
		entry: textOf(entry),
	}
}

export const Route = createFileRoute('/infra/audit')({
	validateSearch: readSearch,
	loaderDeps: ({ search: { query, period } }) => ({ query, period }),
	loader: ({
		context: { ports, queryClient },
		deps: { query = '', period = defaultPeriod },
		location,
	}) => {
		const filter = { query: parseQuery(query), period }
		const { entry } = readSearch(location.search)
		void Promise.allSettled([
			queryClient.query(auditQueries.summary(ports.audit, filter)),
			queryClient.infiniteQuery(
				auditQueries.entries(ports.audit, filter, entry),
			),
		])
	},
	head: () => ({ meta: [{ title: 'Journal · Calada' }] }),
	component: Audit,
})

function Audit() {
	const { query = '', period = defaultPeriod, entry } = Route.useSearch()
	const navigate = Route.useNavigate()
	const change = (update: (search: JournalSearch) => JournalSearch) =>
		navigate({
			search: (search) => ({ ...search, ...update(search) }),
			replace: true,
			resetScroll: false,
		})

	return (
		<Journal
			query={query}
			period={period}
			openEntry={entry}
			onQuery={(query) => change(() => ({ query: query || undefined }))}
			onPeriod={(period) => change(() => ({ period: periodOf(period) }))}
			onToggleFilter={(filter) =>
				change(({ query = '' }) => ({
					query: toggleFilter(query, filter) || undefined,
				}))
			}
			onOpen={(entry) => change(() => ({ entry }))}
		/>
	)
}
