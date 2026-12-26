import { Link, useNavigate } from '@tanstack/react-router'
import { canCreateProjects } from '#/modules/session/domain/session'
import { useSession } from '#/modules/session/hooks/use-session'
import { button } from '#/shared/ui/button-styles'
import { Dialog } from '#/shared/ui/dialog'
import { NameForm } from '#/shared/ui/name-form'
import { Section } from '#/shared/ui/section'
import { TeamNameTaken } from '../domain/create-team'
import type { Team } from '../domain/team'
import { useCreateProject } from '../hooks/use-teams'
import { texts } from '../texts'

export function TeamProjects({ team }: { readonly team: Team }) {
	const session = useSession()
	const canCreate = canCreateProjects(session, team)
	const reachable = new Set(session.projects.map(({ id }) => id))

	return (
		<Section
			title={texts.projects.title}
			action={canCreate && <CreateProject team={team} />}
		>
			{team.projects.length === 0 ? (
				<p className="text-[14px] text-muted">
					{canCreate ? texts.projects.emptyForOwner : texts.projects.empty}
				</p>
			) : (
				<ul className="flex flex-wrap gap-x-4 gap-y-1 text-[14px]">
					{team.projects.map(({ id, name }) => (
						<li key={id}>
							{reachable.has(id) ? (
								<Link
									to="/projects/$project"
									params={{ project: id }}
									className="underline decoration-border-strong underline-offset-2 hover:decoration-current"
								>
									{name}
								</Link>
							) : (
								name
							)}
						</li>
					))}
				</ul>
			)}
		</Section>
	)
}

function CreateProject({ team }: { readonly team: Team }) {
	return (
		<Dialog
			trigger={
				<button type="button" className={button({ intent: 'secondary' })}>
					{texts.createProject.open}
				</button>
			}
			title={texts.createProject.title(team.name)}
			description={texts.createProject.description}
		>
			{(close) => <CreateProjectForm team={team} onCreated={close} />}
		</Dialog>
	)
}

function CreateProjectForm({
	team,
	onCreated,
}: {
	readonly team: Team
	readonly onCreated: () => void
}) {
	const navigate = useNavigate()
	return (
		<NameForm
			field={texts.createProject.field}
			texts={texts.createProject}
			change={useCreateProject(team)}
			isTaken={(error) => error instanceof TeamNameTaken}
			onChanged={({ id }) => {
				onCreated()
				void navigate({ to: '/projects/$project', params: { project: id } })
			}}
		/>
	)
}
