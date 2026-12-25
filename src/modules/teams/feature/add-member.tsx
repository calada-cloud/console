import type { Ref } from 'react'
import {
	candidatesFor,
	type Person,
} from '#/modules/organizations/domain/people'
import { usePeople } from '#/modules/organizations/hooks/use-organizations'
import { texts as organizationTexts } from '#/modules/organizations/texts'
import { MemberForm } from '#/modules/organizations/ui/member-form'
import { button } from '#/shared/ui/button-styles'
import { Dialog } from '#/shared/ui/dialog'
import { Loadable, type Loading } from '#/shared/ui/loadable'
import { Skeleton } from '#/shared/ui/skeleton'
import { memberRoles, type Team } from '../domain/team'
import { useAddMember } from '../hooks/use-teams'
import { texts } from '../texts'

interface AddMemberProps {
	readonly ref?: Ref<HTMLButtonElement>
	readonly team: Team
	readonly onAdded: (person: Person) => void
}

export function AddMember({ ref, team, onAdded }: AddMemberProps) {
	const people = usePeople()
	return (
		<Dialog
			trigger={
				<button
					ref={ref}
					type="button"
					className={button({ intent: 'secondary' })}
				>
					{texts.add.open}
				</button>
			}
			title={texts.add.title(team.name)}
			description={texts.add.description}
		>
			{(close) => (
				<AddMemberForm
					team={team}
					people={people}
					onAdded={(person) => {
						close()
						onAdded(person)
					}}
				/>
			)}
		</Dialog>
	)
}

interface AddMemberFormProps extends Omit<AddMemberProps, 'ref'> {
	readonly people: Loading<readonly Person[]>
}

function AddMemberForm({ team, people, onAdded }: AddMemberFormProps) {
	const add = useAddMember(team)
	return (
		<Loadable
			source={people}
			texts={organizationTexts.person}
			skeleton={<Skeleton className="h-[204px]" />}
		>
			{(loaded) => (
				<MemberForm
					candidates={candidatesFor(team.members, loaded)}
					roles={memberRoles.map((role) => ({
						value: role,
						label: texts.roles[role],
						rights: texts.members.rightsOf[role],
					}))}
					initialRole="developer"
					isPending={add.isPending}
					error={add.error}
					onAdd={(person, role) =>
						add.mutate(
							{ person: person.id, role },
							{ onSuccess: () => onAdded(person) },
						)
					}
				/>
			)}
		</Loadable>
	)
}
