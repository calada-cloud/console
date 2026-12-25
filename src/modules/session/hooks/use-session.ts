import { useSuspenseQuery } from '@tanstack/react-query'
import { usePorts } from '#/app/use-ports'
import {
	canChangeServices,
	type Project,
	type Session,
} from '../domain/session'
import { sessionQueries } from './session-queries'

export function useSession(): Session {
	return useSuspenseQuery(sessionQueries.current(usePorts().session)).data
}

export function useCanChangeServices(project: Project): boolean {
	return canChangeServices(useSession(), project)
}
