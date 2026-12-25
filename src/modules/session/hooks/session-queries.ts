import { queryOptions } from '@tanstack/react-query'
import type { SessionPort } from '../domain/session.port'

export const sessionQueries = {
	current: (port: SessionPort) =>
		queryOptions({
			queryKey: ['session', 'current'],
			queryFn: ({ signal }) => port.current(signal),
			staleTime: Number.POSITIVE_INFINITY,
		}),
}
