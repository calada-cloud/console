import { createFileRoute } from '@tanstack/react-router'
import {
	parseServiceKind,
	type ServiceKind,
} from '#/modules/services/domain/service-kind'
import { UpcomingScreen } from '#/shared/ui/upcoming-screen'

interface ServicesSearch {
	readonly type?: ServiceKind
}

export const Route = createFileRoute('/projets/$projet/services/')({
	validateSearch: (search: Record<string, unknown>): ServicesSearch => {
		const type = parseServiceKind(search.type)
		return type ? { type } : {}
	},
	head: () => ({ meta: [{ title: 'Services · Calada' }] }),
	component: () => <UpcomingScreen title="Services" />,
})
