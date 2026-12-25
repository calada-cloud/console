import { QueryClient } from '@tanstack/react-query'
import { createRouter, type RouterHistory } from '@tanstack/react-router'
import { routeTree } from '#/routeTree.gen'
import type { Ports } from './ports'
import { RouteError, RouteNotFound } from './route-error'

export interface RouterContext {
	readonly ports: Ports
	readonly queryClient: QueryClient
}

export function createAppRouter(ports: Ports, history?: RouterHistory) {
	const queryClient = new QueryClient({
		defaultOptions: { queries: { retry: false, retryOnMount: false } },
	})

	return createRouter({
		routeTree,
		...(history && { history }),
		context: { ports, queryClient },
		defaultPreload: 'intent',
		defaultPreloadStaleTime: 0,
		defaultPendingMs: 150,
		defaultPendingMinMs: 300,
		defaultErrorComponent: RouteError,
		defaultNotFoundComponent: RouteNotFound,
		scrollRestoration: true,
	})
}

declare module '@tanstack/react-router' {
	interface Register {
		router: ReturnType<typeof createAppRouter>
	}
}
