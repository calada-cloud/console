import { createFileRoute } from '@tanstack/react-router'
import { findProject } from '#/modules/session/domain/session'

export const Route = createFileRoute('/projects/$project')({
	beforeLoad: ({ context, params }) => ({
		project: findProject(context.session, params.project),
	}),
})
