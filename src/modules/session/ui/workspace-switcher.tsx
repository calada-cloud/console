import { Link } from '@tanstack/react-router'
import { Check, ChevronsUpDown } from 'lucide-react'
import { DropdownMenu } from 'radix-ui'
import type { ReactNode } from 'react'
import { menuContent, menuItem } from '#/shared/ui/menu-styles'
import type { Project } from '../domain/session'
import { texts } from '../texts'

interface WorkspaceSwitcherProps {
	readonly project: Project
	readonly projects: readonly Project[]
	readonly organizationProjects: readonly Project[]
}

const row = 'flex w-full items-center gap-2.5 px-2.5 text-left text-[14px]'

export function WorkspaceSwitcher({
	project,
	projects,
	organizationProjects,
}: WorkspaceSwitcherProps) {
	const { organization } = project

	return (
		<div className="squircle rounded-[9px] border border-track bg-white">
			{organizationProjects.length > 1 ? (
				<ProjectMenu
					label={texts.switchOrganization}
					className="min-h-9 rounded-t-[9px] text-[13px]"
					trigger={organization.name}
					entries={organizationProjects.map((candidate) => ({
						project: candidate,
						selected: candidate.organization.id === organization.id,
						content: candidate.organization.name,
					}))}
				/>
			) : (
				<div className={`${row} min-h-9 text-[13px]`}>{organization.name}</div>
			)}
			<div className="border-border border-t">
				<ProjectMenu
					label={texts.switchProject}
					className="min-h-[46px] rounded-b-[9px]"
					trigger={<ProjectName project={project} />}
					entries={projects.map((candidate) => ({
						project: candidate,
						selected: candidate.id === project.id,
						content: <ProjectName project={candidate} />,
					}))}
				/>
			</div>
		</div>
	)
}

interface ProjectMenuProps {
	readonly label: string
	readonly className: string
	readonly trigger: ReactNode
	readonly entries: readonly {
		readonly project: Project
		readonly selected: boolean
		readonly content: ReactNode
	}[]
}

function ProjectMenu({ label, className, trigger, entries }: ProjectMenuProps) {
	return (
		<DropdownMenu.Root modal={false}>
			<DropdownMenu.Trigger
				className={`${row} ${className} -outline-offset-2 cursor-pointer`}
			>
				<span className="sr-only">{label}</span>
				<span className="min-w-0 flex-1">{trigger}</span>
				<ChevronsUpDown size={14} className="text-muted" aria-hidden />
			</DropdownMenu.Trigger>
			<DropdownMenu.Content
				className={`${menuContent} w-[232px]`}
				sideOffset={6}
			>
				{entries.map(({ project, selected, content }) => (
					<DropdownMenu.Item key={project.id} asChild>
						<Link
							to="/projets/$projet"
							params={{ projet: project.id }}
							className={menuItem}
						>
							<span className="min-w-0 flex-1 py-1.5">{content}</span>
							{selected && <Check size={16} aria-hidden />}
						</Link>
					</DropdownMenu.Item>
				))}
			</DropdownMenu.Content>
		</DropdownMenu.Root>
	)
}

function ProjectName({ project }: { readonly project: Project }) {
	return (
		<>
			<span className="block font-semibold">{project.name}</span>
			<span className="block text-[12px] text-muted">{project.team.name}</span>
		</>
	)
}
