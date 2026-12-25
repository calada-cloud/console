import { Forbidden, NotFound } from '#/shared/domain/errors'
import type {
	OrganizationId,
	ProjectId,
	TeamId,
} from '#/shared/domain/identifiers'

export type Role = 'infra' | 'developer'

export interface User {
	readonly id: string
	readonly name: string
	readonly title: string
}

export interface Organization {
	readonly id: OrganizationId
	readonly name: string
}

export interface Project {
	readonly id: ProjectId
	readonly name: string
	readonly organization: Organization
	readonly team: { readonly id: TeamId; readonly name: string }
}

export interface OrganizationSummary {
	readonly organization: Organization
	readonly firstProject: Project
	readonly projectCount: number
}

export interface Session {
	readonly user: User
	readonly role: Role
	readonly projects: readonly Project[]
	readonly currentProject: Project
}

export function isInfra(session: Session): boolean {
	return session.role === 'infra'
}

export function requireInfra(session: Session): void {
	if (!isInfra(session)) throw new Forbidden()
}

export function findProject(session: Session, id: string): Project {
	const project = session.projects.find((candidate) => candidate.id === id)
	if (!project) throw new NotFound()
	return project
}

export function organizationsOf(
	session: Session,
): readonly OrganizationSummary[] {
	return session.projects.flatMap((project) => {
		const { organization } = project
		const projects = projectsIn(session, organization)
		return projects[0] === project
			? [{ organization, firstProject: project, projectCount: projects.length }]
			: []
	})
}

export function projectsIn(
	session: Session,
	organization: Organization,
): readonly Project[] {
	return session.projects.filter(
		(project) => project.organization.id === organization.id,
	)
}
