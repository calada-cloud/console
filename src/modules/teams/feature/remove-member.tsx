import { texts as organizationTexts } from '#/modules/organizations/texts'
import { RemoveMemberDialog } from '#/modules/organizations/ui/remove-member-dialog'
import { ConfirmForm } from '#/shared/ui/confirm-form'
import { LastTeamOwner, type Member, type Team } from '../domain/team'
import { useRemoveMember } from '../hooks/use-teams'
import { texts } from '../texts'

interface RemoveMemberProps {
	readonly team: Team
	readonly member: Member
	/** Returns what takes the focus: the row leaves with its button. */
	readonly onRemoved: () => HTMLElement | null
}

export function RemoveMember({ team, member, onRemoved }: RemoveMemberProps) {
	return (
		<RemoveMemberDialog
			person={member.name}
			title={texts.remove.title(member.name, team.name)}
			description={texts.remove.description(team.organization.name)}
		>
			{(close) => (
				<RemoveMemberForm
					team={team}
					member={member}
					onRemoved={() => close(onRemoved())}
				/>
			)}
		</RemoveMemberDialog>
	)
}

function RemoveMemberForm({
	team,
	member,
	onRemoved,
}: Omit<RemoveMemberProps, 'onRemoved'> & { readonly onRemoved: () => void }) {
	const remove = useRemoveMember(team)
	return (
		<ConfirmForm
			submit={texts.remove.submit}
			pending={organizationTexts.remove.pending}
			isPending={remove.isPending}
			error={
				remove.error
					? remove.error instanceof LastTeamOwner
						? texts.remove.refused
						: organizationTexts.remove.failed
					: undefined
			}
			onConfirm={() => remove.mutate(member.id, { onSuccess: onRemoved })}
		>
			<p>{texts.remove.accessKept}</p>
		</ConfirmForm>
	)
}
