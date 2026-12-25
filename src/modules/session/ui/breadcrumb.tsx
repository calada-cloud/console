import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { CaladaMark } from '#/shared/ui/calada-mark'
import { type Place, projectsIn, type Session } from '../domain/session'
import { texts } from '../texts'
import { BreadcrumbMenu } from './breadcrumb-menu'
import { organizationEntries, projectEntries } from './search-entries'

interface BreadcrumbProps {
	readonly session: Session
	readonly place: Place
	/** At the end of the organizations, for those who may create one. */
	readonly createOrganization: ((close: () => void) => ReactNode) | undefined
}

const segment =
	'squircle flex min-h-9 min-w-0 items-center gap-2 rounded-[9px] px-2'

export function Breadcrumb({
	session,
	place,
	createOrganization,
}: BreadcrumbProps) {
	const { organization, project } = place
	const projects = projectsIn(session, organization)
	const organizationName = (
		<>
			<span
				aria-hidden
				className="squircle flex size-6 flex-none items-center justify-center rounded-[6px] bg-action font-semibold text-[12px] text-on-action"
			>
				{organization.name.charAt(0)}
			</span>
			<span className="truncate font-semibold max-sm:sr-only">
				{organization.name}
			</span>
		</>
	)
	const projectName = project && (
		<>
			<span className="truncate font-semibold">{project.name}</span>
			<span className="truncate text-subtle max-sm:sr-only">
				{project.team.name}
			</span>
		</>
	)

	return (
		<nav aria-label={texts.breadcrumb} className="min-w-0 flex-1 text-[14px]">
			<ol className="flex items-center gap-1">
				<li className="flex-none">
					<Link
						to="/"
						aria-label={texts.homeLink}
						className="flex items-center gap-[9px] pr-1.5"
					>
						<CaladaMark />
						<span className="font-bold text-[18px] leading-none tracking-[-0.04em] max-lg:hidden">
							{texts.productName}
						</span>
					</Link>
				</li>
				<Segment>
					{session.organizations.length > 1 || createOrganization ? (
						<BreadcrumbMenu
							texts={texts.organizationMenu}
							entries={organizationEntries(session, place)}
							footer={createOrganization}
						>
							{organizationName}
						</BreadcrumbMenu>
					) : (
						<Link
							to="/organizations/$organization"
							params={{ organization: organization.id }}
							className={`${segment} hover:bg-rail-accent`}
						>
							{organizationName}
						</Link>
					)}
				</Segment>
				{project && (
					<Segment>
						{projects.length > 1 ? (
							<BreadcrumbMenu
								texts={texts.projectMenu}
								entries={projectEntries(
									projects,
									project,
									({ team }) => team.name,
								)}
							>
								{projectName}
							</BreadcrumbMenu>
						) : (
							<span className={segment}>{projectName}</span>
						)}
					</Segment>
				)}
			</ol>
		</nav>
	)
}

function Segment({ children }: { readonly children: ReactNode }) {
	return (
		<li className="flex min-w-0 items-center gap-1">
			<span aria-hidden className="flex-none text-[18px] text-faint">
				/
			</span>
			{children}
		</li>
	)
}
