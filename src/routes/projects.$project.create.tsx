import { createFileRoute } from '@tanstack/react-router'
import { requireServiceChanges } from '#/modules/session/domain/session'

export const Route = createFileRoute('/projects/$project/create')({
	beforeLoad: ({ context: { session, project } }) =>
		requireServiceChanges(session, project),
})
