import { queryOptions } from '@tanstack/react-query'
import type { PlatformPort } from '../domain/platform.port'

export const platformQueries = {
	current: (port: PlatformPort) =>
		queryOptions({
			queryKey: ['platform'],
			queryFn: ({ signal }) => port.get(signal),
		}),
}
