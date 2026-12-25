import { type LinkProps, linkOptions } from '@tanstack/react-router'
import {
	AppWindow,
	Archive,
	ChartNoAxesColumn,
	Database,
	History,
	House,
	type LucideIcon,
	Plus,
	Users,
} from 'lucide-react'
import type { ServiceKind } from '#/modules/services/domain/service-kind'
import type { Place, Project, ReachableOrganization } from '../domain/session'
import { texts } from '../texts'

interface NavigationEntry {
	readonly name: string
	readonly icon: LucideIcon
	readonly link: LinkProps
	readonly kind?: ServiceKind
	/** Stays the current entry on the page of a team. */
	readonly holdsTeams?: boolean
}

interface NavigationGroup {
	readonly label: string
	readonly entries: readonly NavigationEntry[]
}

export function navigationGroups(
	{ organization, project }: Place,
	showInfrastructure: boolean,
): readonly NavigationGroup[] {
	return [
		...(project ? projectGroups(project) : []),
		organizationGroup(organization),
		...(showInfrastructure ? [infrastructureGroup] : []),
	]
}

function projectGroups(project: Project): readonly NavigationGroup[] {
	const params = { project: project.id }
	const servicesPage = '/projects/$project/services'

	const projectGroup: NavigationGroup = {
		label: texts.project,
		entries: [
			{
				name: texts.createService,
				icon: Plus,
				link: linkOptions({ to: '/projects/$project/create', params }),
			},
			{
				name: texts.projectHome,
				icon: House,
				link: linkOptions({
					to: '/projects/$project',
					params,
					activeOptions: { exact: true },
				}),
			},
		],
	}
	const servicesGroup: NavigationGroup = {
		label: texts.services,
		entries: [
			{
				name: texts.databases,
				kind: 'db',
				icon: Database,
				link: linkOptions({ to: servicesPage, params, search: { type: 'db' } }),
			},
			{
				name: texts.storages,
				kind: 'storage',
				icon: Archive,
				link: linkOptions({
					to: servicesPage,
					params,
					search: { type: 'storage' },
				}),
			},
			{
				name: texts.applications,
				kind: 'app',
				icon: AppWindow,
				link: linkOptions({
					to: servicesPage,
					params,
					search: { type: 'app' },
				}),
			},
		],
	}
	return [projectGroup, servicesGroup]
}

function organizationGroup({
	id,
	manages,
}: ReachableOrganization): NavigationGroup {
	const params = { organization: id }
	return {
		label: texts.organization,
		entries: [
			{
				name: texts.teams,
				icon: Users,
				holdsTeams: true,
				link: linkOptions({
					to: '/organizations/$organization',
					params,
					activeOptions: { exact: true },
				}),
			},
			...(manages
				? [
						{
							name: texts.organizationJournal,
							icon: History,
							link: linkOptions({
								to: '/organizations/$organization/audit',
								params,
							}),
						},
					]
				: []),
		],
	}
}

const infrastructureGroup: NavigationGroup = {
	label: texts.infrastructure,
	entries: [
		{
			name: texts.overview,
			icon: ChartNoAxesColumn,
			link: linkOptions({ to: '/infra', activeOptions: { exact: true } }),
		},
		{
			name: texts.journal,
			icon: History,
			link: linkOptions({ to: '/infra/audit' }),
		},
	],
}
