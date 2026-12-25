import { Link } from '@tanstack/react-router'
import { isIn, isLedOnlyBy, type Team } from '#/modules/teams/domain/team'
import { button } from '#/shared/ui/button-styles'
import { Dialog, DialogActions } from '#/shared/ui/dialog'
import { Loadable, type Loading } from '#/shared/ui/loadable'
import { Skeleton } from '#/shared/ui/skeleton'
import {
	LastTeamOwner,
	type Organization,
	type OrganizationMember,
} from '../domain/organization'
import { useRemoveMember } from '../hooks/use-organizations'
import { texts } from '../texts'

interface RemoveMemberProps {
	readonly organization: Organization
	readonly member: OrganizationMember
	/** The teams of the organization. */
	readonly teams: Loading<readonly Team[]>
	/** Returns what takes the focus: the row leaves with its button. */
	readonly onRemoved: () => HTMLElement | null
}

const list = new Intl.ListFormat('fr-FR')

export function RemoveMember({
	organization,
	member,
	teams,
	onRemoved,
}: RemoveMemberProps) {
	const { name } = member
	const ledAlone = teams.data?.filter((team) => isLedOnlyBy(team, member)) ?? []
	return (
		<Dialog
			trigger={
				<button
					type="button"
					aria-label={texts.remove.label(name)}
					className="-mr-2 min-h-8 cursor-pointer rounded-[8px] px-2 font-medium text-danger-ink hover:bg-secondary"
				>
					{texts.remove.open}
				</button>
			}
			title={texts.remove.title(name)}
			description={
				ledAlone.length > 0
					? texts.remove.leadsAlone(ledAlone.length)
					: texts.remove.description
			}
		>
			{(close) => (
				<Loadable
					source={teams}
					texts={texts.teams}
					skeleton={<Skeleton className="h-[72px]" />}
				>
					{(loaded) =>
						ledAlone.length > 0 ? (
							<TeamsToHandOver teams={ledAlone} />
						) : (
							<RemoveMemberForm
								organization={organization}
								member={member}
								teams={loaded.filter((team) => isIn(team, member))}
								onRemoved={() => close(onRemoved())}
							/>
						)
					}
				</Loadable>
			)}
		</Dialog>
	)
}

function TeamsToHandOver({ teams }: { readonly teams: readonly Team[] }) {
	return (
		<>
			<p>{texts.remove.addOwnerFirst}</p>
			<ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
				{teams.map(({ id, name, organization }) => (
					<li key={id}>
						<Link
							to="/organizations/$organization/teams/$team"
							params={{ organization: organization.id, team: id }}
							className="font-medium underline decoration-border-strong underline-offset-2 hover:decoration-current"
						>
							{name}
						</Link>
					</li>
				))}
			</ul>
		</>
	)
}

interface RemoveMemberFormProps
	extends Omit<RemoveMemberProps, 'teams' | 'onRemoved'> {
	/** The teams the person leaves. */
	readonly teams: readonly Team[]
	readonly onRemoved: () => void
}

function RemoveMemberForm({
	organization,
	member,
	teams,
	onRemoved,
}: RemoveMemberFormProps) {
	const remove = useRemoveMember(organization.id)
	return (
		<form
			onSubmit={(event) => {
				event.preventDefault()
				if (!remove.isPending)
					remove.mutate(member.id, { onSuccess: onRemoved })
			}}
		>
			{teams.length > 0 && (
				<p>
					{texts.remove.leaves(
						list.format(teams.map(({ name }) => name)),
						teams.length,
					)}
				</p>
			)}
			<DialogActions
				error={
					remove.error
						? remove.error instanceof LastTeamOwner
							? texts.remove.refused
							: texts.remove.failed
						: undefined
				}
			>
				<button
					type="submit"
					aria-disabled={remove.isPending}
					className={button({ intent: 'danger' })}
				>
					{remove.isPending ? texts.remove.pending : texts.remove.submit}
				</button>
			</DialogActions>
		</form>
	)
}
