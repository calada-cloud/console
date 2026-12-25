import { linkOptions } from '@tanstack/react-router'
import type { Service } from '#/modules/services/domain/service'
import { texts as serviceTexts } from '#/modules/services/texts'
import {
	type Place,
	type Project,
	projectsIn,
	type Session,
} from '../domain/session'
import { texts } from '../texts'
import { navigationGroups } from './navigation-groups'
import type { SearchEntry, SearchGroup } from './search-list'

interface SearchScope {
	readonly session: Session
	readonly place: Place
	readonly showInfrastructure: boolean
	readonly services: readonly Service[]
}

export function searchGroups({
	session,
	place,
	showInfrastructure,
	services,
}: SearchScope): readonly SearchGroup[] {
	const { project } = place
	return [
		{
			heading: texts.search.pages,
			entries: navigationGroups(place, showInfrastructure).flatMap(
				({ label, entries }) =>
					entries.map((entry) => ({ ...entry, detail: label })),
			),
		},
		{
			heading: texts.services,
			entries: project
				? services.map(({ name, kind }) => ({
						name,
						detail: serviceTexts.kinds[kind].name,
						link: linkOptions({
							to: '/projects/$project/services/$name',
							params: { project: project.id, name },
						}),
					}))
				: [],
		},
		{
			heading: texts.projectMenu.heading,
			entries: projectEntries(
				session.projects,
				project,
				({ organization }) => organization.name,
			),
		},
		{
			heading: texts.organizationMenu.heading,
			entries: organizationEntries(session, place),
		},
	]
}

export function organizationEntries(
	session: Session,
	active: Place,
): readonly SearchEntry[] {
	return session.organizations.map((organization) => ({
		name: organization.name,
		detail: texts.projectCount(projectsIn(session, organization).length),
		selected: organization.id === active.organization.id,
		link: linkOptions({
			to: '/organizations/$organization',
			params: { organization: organization.id },
		}),
	}))
}

export function projectEntries(
	projects: readonly Project[],
	active: Project | undefined,
	detail: (project: Project) => string,
): readonly SearchEntry[] {
	return projects.map((project) => ({
		name: project.name,
		detail: detail(project),
		selected: project.id === active?.id,
		link: linkOptions({
			to: '/projects/$project',
			params: { project: project.id },
		}),
	}))
}
