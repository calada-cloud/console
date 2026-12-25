import { Link } from '@tanstack/react-router'
import { Check, ChevronsUpDown } from 'lucide-react'
import { DropdownMenu } from 'radix-ui'
import { menuContent, menuItem } from '#/shared/ui/menu-styles'
import type { Project } from '../domain/session'
import { texts } from '../texts'

interface ProjectSwitcherProps {
	readonly project: Project
	readonly projects: readonly Project[]
}

export function ProjectSwitcher({ project, projects }: ProjectSwitcherProps) {
	return (
		<DropdownMenu.Root modal={false}>
			<DropdownMenu.Trigger className="squircle flex min-h-[46px] w-full cursor-pointer items-center gap-2.5 rounded-[9px] border border-track bg-white px-2.5 text-left text-[14px]">
				<span className="sr-only">{texts.switchProject}</span>
				<ProjectName project={project} />
				<ChevronsUpDown size={14} className="text-muted" aria-hidden />
			</DropdownMenu.Trigger>

			<DropdownMenu.Content
				className={`${menuContent} w-[232px]`}
				sideOffset={6}
			>
				{projects.map((candidate) => (
					<DropdownMenu.Item key={candidate.id} asChild>
						<Link
							to="/projets/$projet"
							params={{ projet: candidate.id }}
							className={`${menuItem} min-h-[46px]`}
						>
							<ProjectName project={candidate} />
							{candidate.id === project.id && <Check size={16} aria-hidden />}
						</Link>
					</DropdownMenu.Item>
				))}
			</DropdownMenu.Content>
		</DropdownMenu.Root>
	)
}

function ProjectName({ project }: { readonly project: Project }) {
	return (
		<span className="min-w-0 flex-1">
			<span className="block font-semibold">{project.name}</span>
			<span className="block text-[12px] text-muted">{project.team.name}</span>
		</span>
	)
}
