import {
	createRootRouteWithContext,
	HeadContent,
	Outlet,
} from '@tanstack/react-router'
import { RootError } from '#/app/route-error'
import type { RouterContext } from '#/app/router'
import { ConsoleLayout } from '#/modules/session/feature/console-layout'
import { sessionQueries } from '#/modules/session/hooks/session-queries'
import { ConsoleSkeleton } from '#/modules/session/ui/console-skeleton'

export const Route = createRootRouteWithContext<RouterContext>()({
	head: () => ({ meta: [{ title: 'Calada' }] }),
	beforeLoad: async ({ context }) => ({
		session: await context.queryClient.query({
			...sessionQueries.current(context.ports.session),
			staleTime: 'static',
		}),
	}),
	errorComponent: RootError,
	pendingComponent: ConsoleSkeleton,
	component: () => (
		<ConsoleLayout>
			<HeadContent />
			<Outlet />
		</ConsoleLayout>
	),
})
