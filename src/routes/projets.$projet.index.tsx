import { createFileRoute } from '@tanstack/react-router'
import { UpcomingScreen } from '#/shared/ui/upcoming-screen'

export const Route = createFileRoute('/projets/$projet/')({
	head: ({ match }) => ({
		meta: [{ title: `${match.context.project.name} · Calada` }],
	}),
	component: ProjectHome,
})

function ProjectHome() {
	const { project } = Route.useRouteContext()
	return <UpcomingScreen title={project.name} />
}
