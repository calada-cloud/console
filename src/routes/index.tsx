import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/')({
	beforeLoad: ({ context }) => {
		throw redirect({
			to: '/projects/$project',
			params: { project: context.session.currentProject.id },
			replace: true,
		})
	},
})
