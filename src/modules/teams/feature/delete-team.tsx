import { useNavigate } from '@tanstack/react-router'
import {
	deletedCount,
	type Quota,
	serviceCount,
} from '#/modules/quotas/domain/quota'
import { button } from '#/shared/ui/button-styles'
import { ConfirmForm } from '#/shared/ui/confirm-form'
import { Dialog } from '#/shared/ui/dialog'
import { type Team, TeamNotEmpty } from '../domain/team'
import { useDeleteTeam } from '../hooks/use-teams'
import { texts } from '../texts'

interface DeleteTeamProps {
	readonly team: Team
	readonly quota: Quota
}

export function DeleteTeam({ team, quota }: DeleteTeamProps) {
	const services = serviceCount(quota)
	const deleted = deletedCount(quota)
	const isEmpty = services + deleted === 0
	return (
		<footer className="flex flex-wrap items-center justify-between gap-3 border-border border-t pt-5">
			<p className="text-[14px] text-muted">
				{isEmpty
					? texts.deletion.final
					: texts.deletion.notEmpty(team.name, services, deleted)}
			</p>
			{isEmpty && (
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
