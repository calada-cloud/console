import { createFileRoute } from '@tanstack/react-router'
import { Journal } from '#/modules/audit/feature/journal'
import { readJournalSearch } from '#/modules/audit/feature/journal-search'
import { loadJournal } from '#/modules/audit/feature/load-journal'
import { requireManager } from '#/modules/session/domain/session'

export const Route = createFileRoute('/organizations/$organization/audit')({
	validateSearch: readJournalSearch,
	beforeLoad: ({ context }) => requireManager(context.organization),
	loaderDeps: ({ search: { query, period } }) => ({ query, period }),
	loader: ({
		context: { ports, queryClient, organization },
		deps,
		location,
	}) => {
		const { entry } = readJournalSearch(location.search)
		loadJournal(ports.audit, queryClient, { ...deps, entry }, organization.id)
	},
	head: ({ match }) => ({
		meta: [{ title: `Journal · ${match.context.organization.name} · Calada` }],
	}),
	component: OrganizationJournal,
})

function OrganizationJournal() {
	const { organization } = Route.useRouteContext()
	const navigate = Route.useNavigate()
	return (
		<Journal
			key={organization.id}
			search={Route.useSearch()}
			organization={organization}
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
