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
import type { Project } from '../domain/session'
import { texts } from '../texts'

interface NavigationEntry {
	readonly name: string
	readonly icon: LucideIcon
	readonly link: LinkProps
	readonly kind?: ServiceKind
}

interface NavigationGroup {
	readonly label: string
	readonly entries: readonly NavigationEntry[]
}

export function navigationGroups(
	project: Project,
	showInfrastructure: boolean,
	openTeam: string = project.team.id,
): readonly NavigationGroup[] {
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
	const infrastructureGroup: NavigationGroup = {
		label: texts.infrastructure,
		entries: [
			{
				name: texts.overview,
				icon: ChartNoAxesColumn,
				link: linkOptions({ to: '/infra', activeOptions: { exact: true } }),
			},
			{
				name: texts.teams,
				icon: Users,
				link: linkOptions({
					to: '/infra/teams/$team',
					params: { team: openTeam },
				}),
			},
			{
				name: texts.journal,
				icon: History,
				link: linkOptions({ to: '/infra/audit' }),
			},
		],
	}

	return showInfrastructure
		? [projectGroup, servicesGroup, infrastructureGroup]
		: [projectGroup, servicesGroup]
}
