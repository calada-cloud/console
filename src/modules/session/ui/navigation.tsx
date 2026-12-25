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
import { type ReactNode, useId } from 'react'
import type { Project } from '../domain/session'
import { texts } from '../texts'
import { NavLink } from './nav-link'

interface NavigationProps {
	readonly project: Project
	readonly showInfrastructure: boolean
	readonly account: ReactNode
}

export function Navigation({
	project,
	showInfrastructure,
	account,
}: NavigationProps) {
	const params = { projet: project.id }

	return (
		<nav
			aria-label={texts.navigation}
			className="flex min-h-full flex-col leading-[normal]"
		>
			<div className="flex flex-col gap-[22px] px-2.5 pt-3 pb-5">
				<ul className="flex flex-col gap-px">
					<li>
						<NavLink to="/projets/$projet/creer" params={params} icon={Plus}>
							{texts.createService}
						</NavLink>
					</li>
					<li>
						<NavLink
							to="/projets/$projet"
							params={params}
							activeOptions={{ exact: true }}
							icon={House}
						>
							{texts.projectHome}
						</NavLink>
					</li>
				</ul>
				<NavGroup label={texts.services}>
					<li>
						<NavLink
							to="/projets/$projet/services"
							params={params}
							search={{ type: 'db' }}
							icon={Database}
						>
							{texts.databases}
						</NavLink>
					</li>
					<li>
						<NavLink
							to="/projets/$projet/services"
							params={params}
							search={{ type: 'storage' }}
							icon={Archive}
						>
							{texts.storages}
						</NavLink>
					</li>
					<li>
						<NavLink
							to="/projets/$projet/services"
							params={params}
							search={{ type: 'app' }}
							icon={AppWindow}
						>
							{texts.applications}
						</NavLink>
					</li>
				</NavGroup>
				{showInfrastructure && (
					<NavGroup label={texts.infrastructure}>
						<li>
							<NavLink
								to="/infra"
								activeOptions={{ exact: true }}
								icon={ChartNoAxesColumn}
							>
								{texts.overview}
							</NavLink>
						</li>
						<li>
							<NavLink
								to="/infra/equipes/$equipe"
								params={{ equipe: project.team.id }}
								icon={Users}
							>
								{texts.teams}
							</NavLink>
						</li>
						<li>
							<NavLink to="/infra/journal" icon={History}>
								{texts.journal}
							</NavLink>
						</li>
					</NavGroup>
				)}
			</div>
			<div className="mt-auto border-border border-t">{account}</div>
		</nav>
	)
}

interface NavGroupProps {
	readonly label: string
	readonly children: ReactNode
}

function NavGroup({ label, children }: NavGroupProps) {
	const labelId = useId()
	return (
		<div>
			<div id={labelId} className="px-2.5 pb-[7px] text-[12px] text-muted">
				{label}
			</div>
			<ul aria-labelledby={labelId} className="flex flex-col gap-px">
				{children}
			</ul>
		</div>
	)
}
