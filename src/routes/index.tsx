import { createFileRoute, redirect } from '@tanstack/react-router'
import { placeOf } from '#/modules/session/domain/session'

export const Route = createFileRoute('/')({
	beforeLoad: ({ context }) => {
		const { organization, project } = placeOf(context.session, {})
		throw project
			? redirect({
					to: '/projects/$project',
					params: { project: project.id },
					replace: true,
				})
			: redirect({
					to: '/organizations/$organization',
					params: { organization: organization.id },
					replace: true,
				})
	},
})
