import { createFileRoute } from '@tanstack/react-router'
import { UpcomingScreen } from '#/shared/ui/upcoming-screen'

export const Route = createFileRoute('/projets/$projet/creer/$service')({
	head: () => ({ meta: [{ title: 'Configurer un service · Calada' }] }),
	component: () => <UpcomingScreen title="Configurer un service" />,
})
