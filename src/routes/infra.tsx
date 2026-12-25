import { createFileRoute } from '@tanstack/react-router'
import { requireInfra } from '#/modules/session/domain/session'

export const Route = createFileRoute('/infra')({
	beforeLoad: ({ context }) => requireInfra(context.session),
})
