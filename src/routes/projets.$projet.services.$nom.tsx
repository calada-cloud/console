import { createFileRoute } from '@tanstack/react-router'
import { UpcomingScreen } from '#/shared/ui/upcoming-screen'

export const Route = createFileRoute('/projets/$projet/services/$nom')({
	head: ({ params }) => ({ meta: [{ title: `${params.nom} · Calada` }] }),
	component: Service,
})

function Service() {
	return <UpcomingScreen title={Route.useParams().nom} />
}
