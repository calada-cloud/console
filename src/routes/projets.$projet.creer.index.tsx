import { createFileRoute } from '@tanstack/react-router'
import { UpcomingScreen } from '#/shared/ui/upcoming-screen'

export const Route = createFileRoute('/projets/$projet/creer/')({
	head: () => ({ meta: [{ title: 'Créer un service · Calada' }] }),
	component: () => <UpcomingScreen title="Créer un service" />,
})
