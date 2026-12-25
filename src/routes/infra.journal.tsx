import { createFileRoute } from '@tanstack/react-router'
import { UpcomingScreen } from '#/shared/ui/upcoming-screen'

export const Route = createFileRoute('/infra/journal')({
	head: () => ({ meta: [{ title: 'Journal · Calada' }] }),
	component: () => <UpcomingScreen title="Journal" />,
})
