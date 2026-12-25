import { createFileRoute } from '@tanstack/react-router'
import { UpcomingScreen } from '#/shared/ui/upcoming-screen'

export const Route = createFileRoute('/infra/')({
	head: () => ({ meta: [{ title: 'Vue d’ensemble · Calada' }] }),
	component: () => <UpcomingScreen title="Vue d’ensemble" />,
})
