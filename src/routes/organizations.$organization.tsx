import { createFileRoute } from '@tanstack/react-router'
import { findOrganization } from '#/modules/session/domain/session'

export const Route = createFileRoute('/organizations/$organization')({
	beforeLoad: ({ context, params }) => ({
		organization: findOrganization(context.session, params.organization),
	}),
})
