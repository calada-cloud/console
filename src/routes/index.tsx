import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/')({
	beforeLoad: ({ context }) => {
		throw redirect({
			to: '/projets/$projet',
			params: { projet: context.session.currentProject.id },
			replace: true,
		})
	},
})
