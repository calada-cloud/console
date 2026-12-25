import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { useEffect } from 'react'
import { usePorts } from '#/app/use-ports'
import {
	type Place,
	type Project,
	placeOf,
	type Session,
} from '../domain/session'
import { sessionQueries } from './session-queries'

/** Where one is. The project becomes the current one, for the next visit. */
export function usePlace(session: Session): Place {
	const { session: port } = usePorts()
	const queryClient = useQueryClient()
	const visitedOrganization = useParams({
		strict: false,
		select: ({ organization }) => organization,
	})
	const visitedProject = useParams({
		strict: false,
		select: ({ project }) => project,
	})
	const { mutate: openProject } = useMutation({
		mutationFn: (project: Project) => port.openProject(project.id),
		onMutate: (project) => {
			queryClient.setQueryData(
				sessionQueries.current(port).queryKey,
				(current) => current && { ...current, currentProject: project },
			)
		},
	})
	const place = placeOf(session, {
		organization: visitedOrganization,
		project: visitedProject,
	})
	const { project } = place

	useEffect(() => {
		if (project && project.id !== session.currentProject?.id)
			openProject(project)
	}, [project, session.currentProject?.id, openProject])

	return place
}
