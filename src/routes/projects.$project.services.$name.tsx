import { createFileRoute } from '@tanstack/react-router'
import { UpcomingScreen } from '#/shared/ui/upcoming-screen'

export const Route = createFileRoute('/projects/$project/services/$name')({
	head: ({ params }) => ({ meta: [{ title: `${params.name} · Calada` }] }),
	component: Service,
})

function Service() {
	return <UpcomingScreen title={Route.useParams().name} />
}
