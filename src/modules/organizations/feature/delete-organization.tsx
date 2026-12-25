import { useNavigate } from '@tanstack/react-router'
import { button } from '#/shared/ui/button-styles'
import { Dialog, DialogActions } from '#/shared/ui/dialog'
import {
	type OrganizationDetails,
	OrganizationNotEmpty,
} from '../domain/organization'
import { useDeleteOrganization } from '../hooks/use-organizations'
import { texts } from '../texts'

interface DeleteOrganizationProps {
	readonly organization: OrganizationDetails
	readonly teamCount: number
}

export function DeleteOrganization({
	organization,
	teamCount,
}: DeleteOrganizationProps) {
	const { name, members } = organization
	return (
		<footer className="flex flex-wrap items-center justify-between gap-3 border-border border-t pt-5">
			<p className="text-[14px] text-muted">
				{teamCount > 0
					? texts.deletion.notEmpty(name, teamCount)
					: texts.deletion.final}
			</p>
			{teamCount === 0 && (
				<Dialog
					trigger={
						<button
							type="button"
							className={button({ intent: 'danger-quiet' })}
						>
							{texts.deletion.submit}
						</button>
					}
					title={texts.deletion.title(name)}
					description={texts.deletion.consequence(members.length)}
				>
					{() => <DeleteOrganizationForm organization={organization} />}
				</Dialog>
			)}
		</footer>
	)
}

function DeleteOrganizationForm({
	organization,
}: Pick<DeleteOrganizationProps, 'organization'>) {
	const navigate = useNavigate()
	const remove = useDeleteOrganization()
	return (
		<form
			onSubmit={(event) => {
				event.preventDefault()
				if (remove.isPending) return
				remove.mutate(organization.id, {
					onSuccess: () => navigate({ to: '/infra', replace: true }),
				})
			}}
		>
			<DialogActions
				error={
					remove.error
						? remove.error instanceof OrganizationNotEmpty
							? texts.deletion.refused
							: texts.deletion.failed
						: undefined
				}
			>
				<button
					type="submit"
					aria-disabled={remove.isPending}
					className={button({ intent: 'danger' })}
				>
					{remove.isPending ? texts.deletion.pending : texts.deletion.submit}
				</button>
			</DialogActions>
		</form>
	)
}
