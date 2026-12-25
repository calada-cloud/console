import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { CaladaMark } from '#/shared/ui/calada-mark'
import type { OrganizationSummary, Project } from '../domain/session'
import { texts } from '../texts'
import { BreadcrumbMenu } from './breadcrumb-menu'

interface BreadcrumbProps {
	readonly project: Project
	readonly projects: readonly Project[]
	readonly organizations: readonly OrganizationSummary[]
}

export function Breadcrumb({
	project,
	projects,
	organizations,
}: BreadcrumbProps) {
	const { organization } = project
	const organizationName = (
		<>
			<span
				aria-hidden
				className="squircle flex size-6 flex-none items-center justify-center rounded-[6px] bg-foreground font-semibold text-[12px] text-white"
			>
				{organization.name.charAt(0)}
			</span>
			<span className="truncate font-semibold max-sm:sr-only">
				{organization.name}
			</span>
		</>
	)
	const projectName = (
		<>
			<span className="truncate font-semibold">{project.name}</span>
			<span className="truncate text-muted max-sm:sr-only">
				{project.team.name}
			</span>
		</>
	)

	return (
		<nav
			aria-label={texts.breadcrumb}
			className="min-w-0 flex-1 text-[14px] leading-[normal]"
		>
			<ol className="flex items-center gap-1">
				<li className="flex-none">
					<Link
						to="/projets/$projet"
						params={{ projet: project.id }}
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
					{organizations.length > 1 ? (
						<BreadcrumbMenu
							texts={texts.organizationMenu}
							entries={organizations.map((summary) => {
								const selected = summary.organization.id === organization.id
								return {
									projectId: selected ? project.id : summary.firstProject.id,
									name: summary.organization.name,
									detail: texts.projectCount(summary.projectCount),
									selected,
								}
							})}
						>
							{organizationName}
						</BreadcrumbMenu>
					) : (
						<Label>{organizationName}</Label>
					)}
				</Segment>
				<Segment>
					{projects.length > 1 ? (
						<BreadcrumbMenu
							texts={texts.projectMenu}
							entries={projects.map((candidate) => ({
								projectId: candidate.id,
								name: candidate.name,
								detail: candidate.team.name,
								selected: candidate.id === project.id,
							}))}
						>
							{projectName}
						</BreadcrumbMenu>
					) : (
						<Label>{projectName}</Label>
					)}
				</Segment>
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

function Label({ children }: { readonly children: ReactNode }) {
	return (
		<span className="flex min-h-9 min-w-0 items-center gap-2 px-2">
			{children}
		</span>
	)
}
