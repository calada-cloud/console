import { createFileRoute } from '@tanstack/react-router'
import { Journal } from '#/modules/audit/feature/journal'
import { readJournalSearch } from '#/modules/audit/feature/journal-search'
import { loadJournal } from '#/modules/audit/feature/load-journal'

export const Route = createFileRoute('/infra/audit')({
	validateSearch: readJournalSearch,
	loaderDeps: ({ search: { query, period } }) => ({ query, period }),
	loader: ({ context: { ports, queryClient }, deps, location }) => {
		const { entry } = readJournalSearch(location.search)
		loadJournal(ports.audit, queryClient, { ...deps, entry })
	},
	head: () => ({ meta: [{ title: 'Journal · Calada' }] }),
	component: PlatformJournal,
})

function PlatformJournal() {
	const navigate = Route.useNavigate()
	return (
		<Journal
			search={Route.useSearch()}
			onSearch={(update) =>
				navigate({
					search: (search) => ({ ...search, ...update(search) }),
					replace: true,
					resetScroll: false,
				})
			}
		/>
	)
}
