import { createFileRoute } from '@tanstack/react-router'
import {
	parseServiceKind,
	type ServiceKind,
} from '#/modules/services/domain/service-kind'
import { ServiceList } from '#/modules/services/feature/service-list'
import { servicesQueries } from '#/modules/services/hooks/services-queries'
import { texts } from '#/modules/services/texts'

interface ServicesSearch {
	readonly type?: ServiceKind | undefined
}

export const Route = createFileRoute('/projects/$project/services/')({
	validateSearch: ({ type }: Record<string, unknown>): ServicesSearch => ({
		type: parseServiceKind(type),
	}),
	loader: ({ context: { ports, project, queryClient } }) => {
		void Promise.allSettled([
			queryClient.query(servicesQueries.list(ports.services, project.id)),
			queryClient.query(servicesQueries.deleted(ports.services, project.id)),
		])
	},
	head: ({ match: { search } }) => ({
		meta: [{ title: `${titleOf(search)} · Calada` }],
	}),
	component: Services,
})

function Services() {
	return (
		<ServiceList
			project={Route.useRouteContext().project}
			kind={Route.useSearch().type}
		/>
	)
}

function titleOf({ type }: ServicesSearch): string {
	return type ? texts.kinds[type].page : texts.allServices
}
