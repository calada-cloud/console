import { createFileRoute } from '@tanstack/react-router'
import { UpcomingScreen } from '#/shared/ui/upcoming-screen'

export const Route = createFileRoute('/infra/equipes/$equipe')({
	head: () => ({ meta: [{ title: 'Équipes et quotas · Calada' }] }),
	component: () => <UpcomingScreen title="Équipes et quotas" />,
})
