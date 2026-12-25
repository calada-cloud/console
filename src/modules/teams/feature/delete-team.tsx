import { useNavigate } from '@tanstack/react-router'
import { button } from '#/shared/ui/button-styles'
import { ConfirmForm } from '#/shared/ui/confirm-form'
import { Dialog } from '#/shared/ui/dialog'
import { type Team, TeamNotEmpty } from '../domain/team'
import { useDeleteTeam } from '../hooks/use-teams'
import { texts } from '../texts'

interface DeleteTeamProps {
	readonly team: Team
	readonly serviceCount: number
}

export function DeleteTeam({ team, serviceCount }: DeleteTeamProps) {
	return (
		<footer className="flex flex-wrap items-center justify-between gap-3 border-border border-t pt-5">
			<p className="text-[14px] text-muted">
				{serviceCount > 0
					? texts.deletion.notEmpty(team.name, serviceCount)
					: texts.deletion.final}
			</p>
			{serviceCount === 0 && (
				<Dialog
					trigger={
						<button
							type="button"
							className={button({ intent: 'danger-quiet' })}
						>
							{texts.deletion.submit}
						</button>
					}
					title={texts.deletion.title(team.name)}
					description={texts.deletion.consequence(
						team.projects.map(({ name }) => name),
						team.members.length,
						team.organization.name,
					)}
				>
					{() => <DeleteTeamForm team={team} />}
				</Dialog>
			)}
		</footer>
	)
}

function DeleteTeamForm({ team }: Pick<DeleteTeamProps, 'team'>) {
	const navigate = useNavigate()
	const remove = useDeleteTeam(team, () =>
		navigate({
			to: '/organizations/$organization',
			params: { organization: team.organization.id },
			replace: true,
		}),
	)
	return (
		<ConfirmForm
			submit={texts.deletion.submit}
			pending={texts.deletion.pending}
			isPending={remove.isPending}
			error={
				remove.error
					? remove.error instanceof TeamNotEmpty
						? texts.deletion.refused
						: texts.deletion.failed
					: undefined
			}
			onConfirm={() => remove.mutate()}
		/>
	)
}
