import { type ReactNode, useId } from 'react'
import type { ServiceKind } from '#/modules/services/domain/service-kind'
import type { Project } from '../domain/session'
import { texts } from '../texts'
import { NavLink } from './nav-link'
import { navigationGroups } from './navigation-groups'

interface NavigationProps {
	readonly project: Project
	readonly showInfrastructure: boolean
	readonly serviceCounts: Readonly<Record<ServiceKind, number>> | undefined
	/** The kind of the service whose page is open. */
	readonly openKind: ServiceKind | undefined
	/** The team whose page is open: the entry of the teams stays the current one. */
	readonly openTeam: string | undefined
	readonly quota: ReactNode
}

export function Navigation({
	project,
	showInfrastructure,
	serviceCounts,
	openKind,
	openTeam,
	quota,
}: NavigationProps) {
	const id = useId()

	return (
		<nav
			aria-label={texts.navigation}
			className="flex min-h-full flex-col gap-[22px] px-2.5 pt-3 pb-2.5"
		>
			{navigationGroups(project, showInfrastructure, openTeam).map(
				({ label, entries }, index) => (
					<div key={label}>
						<div
							id={`${id}-${index}`}
							className={
								index === 0
									? 'sr-only'
									: 'px-2.5 pb-[7px] text-[12px] text-muted'
							}
						>
							{label}
						</div>
						<ul
							aria-labelledby={`${id}-${index}`}
							className="flex flex-col gap-px"
						>
							{entries.map(({ name, icon, link, kind }) => (
								<li key={name}>
									<NavLink
										{...link}
										icon={icon}
										count={kind && serviceCounts?.[kind]}
										open={kind !== undefined && kind === openKind}
									>
										{name}
									</NavLink>
								</li>
							))}
						</ul>
					</div>
				),
			)}
			<div className="mt-auto px-0.5">{quota}</div>
		</nav>
	)
}
