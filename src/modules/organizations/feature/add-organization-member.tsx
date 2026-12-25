import type { Ref } from 'react'
import { button } from '#/shared/ui/button-styles'
import { Dialog } from '#/shared/ui/dialog'
import { Loadable, type Loading } from '#/shared/ui/loadable'
import { Skeleton } from '#/shared/ui/skeleton'
import {
	type OrganizationDetails,
	organizationRoles,
} from '../domain/organization'
import { candidatesFor, type Person } from '../domain/people'
import { useAddOrganizationMember, usePeople } from '../hooks/use-organizations'
import { texts } from '../texts'
import { MemberForm } from '../ui/member-form'

interface AddOrganizationMemberProps {
	readonly organization: OrganizationDetails
	readonly onAdded: (person: Person) => void
}

export function AddOrganizationMember({
	ref,
	organization,
	onAdded,
}: AddOrganizationMemberProps & { readonly ref: Ref<HTMLButtonElement> }) {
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
			title={texts.add.title(organization.name)}
			description={texts.add.description}
		>
			{(close) => (
				<AddOrganizationMemberForm
					organization={organization}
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

interface AddOrganizationMemberFormProps extends AddOrganizationMemberProps {
	readonly people: Loading<readonly Person[]>
}

function AddOrganizationMemberForm({
	organization,
	people,
	onAdded,
}: AddOrganizationMemberFormProps) {
	const add = useAddOrganizationMember(organization.id)
	return (
		<Loadable
			source={people}
			texts={texts.person}
			skeleton={<Skeleton className="h-[204px]" />}
		>
			{(loaded) => (
				<MemberForm
					candidates={candidatesFor(organization.members, loaded)}
					roles={organizationRoles.map((role) => ({
						value: role,
						label: texts.roles[role],
						rights: texts.members.rightsOf[role],
					}))}
					initialRole={organization.members.length === 0 ? 'owner' : 'member'}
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
