import { linkOptions } from '@tanstack/react-router'
import {
	AppWindow,
	Archive,
	ChartNoAxesColumn,
	Database,
	History,
	House,
	Plus,
	Users,
} from 'lucide-react'
import type { Project } from '../domain/session'
import { texts } from '../texts'

export function navigationGroups(
	project: Project,
	showInfrastructure: boolean,
) {
	const params = { projet: project.id }
	const servicesPage = '/projets/$projet/services'

	const projectGroup = {
		label: texts.project,
		entries: [
			{
				name: texts.createService,
				icon: Plus,
				link: linkOptions({ to: '/projets/$projet/creer', params }),
			},
			{
				name: texts.projectHome,
				icon: House,
				link: linkOptions({
					to: '/projets/$projet',
					params,
					activeOptions: { exact: true },
				}),
			},
		],
	}
	const servicesGroup = {
		label: texts.services,
		entries: [
			{
				name: texts.databases,
				icon: Database,
				link: linkOptions({ to: servicesPage, params, search: { type: 'db' } }),
			},
			{
				name: texts.storages,
				icon: Archive,
				link: linkOptions({
					to: servicesPage,
					params,
					search: { type: 'storage' },
				}),
			},
			{
				name: texts.applications,
				icon: AppWindow,
				link: linkOptions({
					to: servicesPage,
					params,
					search: { type: 'app' },
				}),
			},
		],
	}
	const infrastructureGroup = {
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
					to: '/infra/equipes/$equipe',
					params: { equipe: project.team.id },
				}),
			},
			{
				name: texts.journal,
				icon: History,
				link: linkOptions({ to: '/infra/journal' }),
			},
		],
	}

	return showInfrastructure
		? [projectGroup, servicesGroup, infrastructureGroup]
		: [projectGroup, servicesGroup]
}
