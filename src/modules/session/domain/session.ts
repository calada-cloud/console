import type { Organization } from '#/modules/organizations/domain/organization'
import {
	isOwnedBy,
	type MemberRole,
	type Team,
} from '#/modules/teams/domain/team'
import { Forbidden, NotFound } from '#/shared/domain/errors'
import type { ProjectId, TeamId } from '#/shared/domain/identifiers'

export type Role = 'infra' | 'developer'

export interface User {
	readonly id: string
	readonly name: string
	readonly title: string
}

export interface ReachableOrganization extends Organization {
	/** For the infra team and the owners of the organization. */
	readonly manages: boolean
}

export interface Project {
	readonly id: ProjectId
	readonly name: string
	readonly organization: Organization
	readonly team: { readonly id: TeamId; readonly name: string }
	/** Missing for the infra team, outside its own teams. */
	readonly memberRole: MemberRole | undefined
}

export interface Session {
	readonly user: User
	readonly role: Role
	readonly organizations: readonly [
		ReachableOrganization,
		...ReachableOrganization[],
	]
	readonly projects: readonly Project[]
	/** Missing when no team of this person has a project. */
	readonly currentProject: Project | undefined
}

export function isInfra(session: Session): boolean {
	return session.role === 'infra'
}

export function requireInfra(session: Session): void {
	if (!isInfra(session)) throw new Forbidden()
}

export function requireManager({ manages }: ReachableOrganization): void {
	if (!manages) throw new Forbidden()
}

/** Someone who only reads a project sees its services, and changes none. */
export function canChangeServices(
	session: Pick<Session, 'role'>,
	{ memberRole }: Pick<Project, 'memberRole'>,
): boolean {
	return (
		session.role === 'infra' ||
		memberRole === 'owner' ||
		memberRole === 'developer'
	)
}

export function requireServiceChanges(
	session: Session,
	project: Project,
): void {
	if (!canChangeServices(session, project)) throw new Forbidden()
}

/** Whoever manages the organization has to be an owner of the team too. */
export function canCreateProjects(
	session: Pick<Session, 'role' | 'user'>,
	team: Team,
): boolean {
	return session.role === 'infra' || isOwnedBy(team, session.user)
}

/** An owner of a team changes its members, whoever manages the organization changes all of it. */
export function requireTeamPage(
	{ user }: Pick<Session, 'user'>,
	{ manages }: ReachableOrganization,
	team: Team,
): void {
	if (!manages && !isOwnedBy(team, user)) throw new Forbidden()
}

export function findProject(session: Session, id: string): Project {
	const project = session.projects.find((candidate) => candidate.id === id)
	if (!project) throw new NotFound()
	return project
}

export function findOrganization(
	session: Session,
	id: string,
): ReachableOrganization {
	const organization = session.organizations.find(
		(candidate) => candidate.id === id,
	)
	if (!organization) throw new NotFound()
	return organization
}

export function projectsIn(
	session: Session,
	organization: Organization,
): readonly Project[] {
	return session.projects.filter(
		(project) => project.organization.id === organization.id,
	)
}

export interface Place {
	readonly organization: ReachableOrganization
	/** Missing when the organization has no project to open. */
	readonly project: Project | undefined
}

/** Where one is: what the address says, or else the last project opened. */
export function placeOf(
	session: Session,
	visited: {
		readonly organization?: string | undefined
		readonly project?: string | undefined
	},
): Place {
	const project =
		session.projects.find(({ id }) => id === visited.project) ??
		session.currentProject
	const organizationWith = (searched: string | undefined) =>
		session.organizations.find(({ id }) => id === searched)
	const organization =
		organizationWith(visited.organization) ??
		organizationWith(project?.organization.id) ??
		session.organizations[0]
	const projects = projectsIn(session, organization)
	return {
		organization,
		project: projects.find(({ id }) => id === project?.id) ?? projects[0],
	}
}
