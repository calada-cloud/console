import { useId } from 'react'
import type { Project } from '../domain/session'
import { texts } from '../texts'
import { NavLink } from './nav-link'
import { navigationGroups } from './navigation-groups'

interface NavigationProps {
	readonly project: Project
	readonly showInfrastructure: boolean
}

export function Navigation({ project, showInfrastructure }: NavigationProps) {
	const id = useId()

	return (
		<nav
			aria-label={texts.navigation}
			className="flex flex-col gap-[22px] px-2.5 pt-3 pb-5"
		>
			{navigationGroups(project, showInfrastructure).map(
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
							{entries.map(({ name, icon, link }) => (
								<li key={name}>
									<NavLink {...link} icon={icon}>
										{name}
									</NavLink>
								</li>
							))}
						</ul>
					</div>
				),
			)}
		</nav>
	)
}
