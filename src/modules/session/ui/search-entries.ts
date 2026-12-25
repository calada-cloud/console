import { linkOptions } from '@tanstack/react-router'
import type { Service } from '#/modules/services/domain/service'
import { texts as serviceTexts } from '#/modules/services/texts'
import type { OrganizationSummary, Project } from '../domain/session'
import { texts } from '../texts'
import { navigationGroups } from './navigation-groups'
import type { SearchEntry, SearchGroup } from './search-list'

interface SearchScope {
	readonly project: Project
	readonly projects: readonly Project[]
	readonly organizations: readonly OrganizationSummary[]
	readonly showInfrastructure: boolean
	readonly services: readonly Service[]
}

export function searchGroups({
	project,
	projects,
	organizations,
	showInfrastructure,
	services,
}: SearchScope): readonly SearchGroup[] {
	return [
		{
			heading: texts.search.pages,
			entries: navigationGroups(project, showInfrastructure).flatMap(
				({ label, entries }) =>
					entries.map((entry) => ({ ...entry, detail: label })),
			),
		},
		{
			heading: texts.services,
			entries: services.map(({ name, kind }) => ({
				name,
				detail: serviceTexts.kinds[kind].name,
				link: linkOptions({
					to: '/projects/$project/services/$name',
					params: { project: project.id, name: name },
				}),
			})),
		},
		{
			heading: texts.projectMenu.heading,
			entries: projectEntries(
				projects,
				project,
				({ organization }) => organization.name,
			),
		},
		{
			heading: texts.organizationMenu.heading,
			entries: organizationEntries(organizations, project),
		},
	]
}

export function organizationEntries(
	organizations: readonly OrganizationSummary[],
	active: Project,
): readonly SearchEntry[] {
	return organizations.map(({ organization, firstProject, projectCount }) => {
		const selected = organization.id === active.organization.id
		return {
			name: organization.name,
			detail: texts.projectCount(projectCount),
			selected,
			link: projectLink(selected ? active : firstProject),
		}
	})
}

export function projectEntries(
	projects: readonly Project[],
	active: Project,
	detail: (project: Project) => string,
): readonly SearchEntry[] {
	return projects.map((project) => ({
		name: project.name,
		detail: detail(project),
		selected: project.id === active.id,
		link: projectLink(project),
	}))
}

function projectLink(project: Project) {
	return linkOptions({
		to: '/projects/$project',
		params: { project: project.id },
	})
}
