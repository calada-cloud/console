import { getRouteApi } from '@tanstack/react-router'
import type { Ports } from './ports'

const root = getRouteApi('__root__')

export function usePorts(): Ports {
	return root.useRouteContext({ select: (context) => context.ports })
}
