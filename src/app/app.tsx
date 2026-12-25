import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from '@tanstack/react-router'
import type { createAppRouter } from './router'

interface AppProps {
	readonly router: ReturnType<typeof createAppRouter>
}

export function App({ router }: AppProps) {
	return (
		<QueryClientProvider client={router.options.context.queryClient}>
			<RouterProvider router={router} />
		</QueryClientProvider>
	)
}
