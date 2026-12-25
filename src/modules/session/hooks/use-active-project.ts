import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useParams } from '@tanstack/react-router'
import { useEffect } from 'react'
import { usePorts } from '#/app/use-ports'
import type { Project, Session } from '../domain/session'
import { sessionQueries } from './session-queries'

export function useActiveProject(session: Session): Project {
	const { session: port } = usePorts()
	const queryClient = useQueryClient()
	const visitedId = useParams({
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

	const active =
		session.projects.find(({ id }) => id === visitedId) ??
		session.currentProject

	useEffect(() => {
		if (active.id !== session.currentProject.id) openProject(active)
	}, [active, session.currentProject.id, openProject])

	return active
}
