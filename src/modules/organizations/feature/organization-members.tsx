import { useRef, useState } from 'react'
import { useSession } from '#/modules/session/hooks/use-session'
import type { Team } from '#/modules/teams/domain/team'
import type { OrganizationId } from '#/shared/domain/identifiers'
import { Loadable, type Loading } from '#/shared/ui/loadable'
import { Section } from '#/shared/ui/section'
import { Skeleton } from '#/shared/ui/skeleton'
import {
	canChange,
	hasOwner,
	type OrganizationDetails,
	type OrganizationMember,
	orderedMembers,
	organizationRoles,
} from '../domain/organization'
import { useSetRole } from '../hooks/use-organizations'
import { texts } from '../texts'
import { MembersTable } from '../ui/members-table'
import { AddOrganizationMember } from './add-organization-member'
import { RemoveMember } from './remove-member'

interface OrganizationMembersProps {
	readonly organization: Loading<OrganizationDetails>
	readonly teams: Loading<readonly Team[]>
	readonly manages: boolean
}

export function OrganizationMembers({
	organization,
	teams,
	manages,
}: OrganizationMembersProps) {
	const { user } = useSession()
	const addMember = useRef<HTMLButtonElement>(null)
	const [done, setDone] = useState('')
	const { data } = organization

	return (
		<Section
			title={texts.members.title}
			action={
				manages &&
				data && (
					<AddOrganizationMember
						ref={addMember}
						organization={data}
						onAdded={({ name }) => setDone(texts.add.done(name, data.name))}
					/>
				)
			}
		>
			<p role="status" className="sr-only">
				{done}
			</p>
			<Loadable
				source={organization}
				texts={texts.members}
				skeleton={<Skeleton className="h-[240px]" />}
			>
				{(loaded) =>
					loaded.members.length === 0 ? (
						<p className="text-[14px] text-muted">{texts.members.empty}</p>
					) : (
						<>
							{!hasOwner(loaded) && (
								<p className="mb-4 text-[14px] text-muted">
									{texts.members.noOwner}
								</p>
							)}
							<MembersTable
								members={orderedMembers(loaded)}
								renderRole={(member) =>
									manages && canChange(member, user) ? (
										<RoleSelect organization={loaded.id} member={member} />
									) : (
										texts.roles[member.role]
									)
								}
								renderAction={
									manages &&
									((member) =>
										canChange(member, user) && (
											<RemoveMember
												organization={loaded}
												member={member}
												teams={teams}
												onRemoved={() => {
													setDone(texts.remove.done(member.name))
													return addMember.current
												}}
											/>
										))
								}
							/>
						</>
					)
				}
			</Loadable>
		</Section>
	)
}

interface RoleSelectProps {
	readonly organization: OrganizationId
	readonly member: OrganizationMember
}

function RoleSelect({ organization, member }: RoleSelectProps) {
	const setRole = useSetRole(organization)
	const shown =
		setRole.isPending && setRole.variables
			? setRole.variables.role
			: member.role

	return (
		<>
			<select
				aria-label={texts.members.roleOf(member.name)}
				value={shown}
				aria-disabled={setRole.isPending}
				onChange={(event) => {
					const role = organizationRoles.find(
						(candidate) => candidate === event.target.value,
					)
					if (role && !setRole.isPending)
						setRole.mutate({ person: member.id, role })
				}}
				className="h-8 w-full max-w-[150px] rounded-[8px] border border-input bg-surface px-1.5"
			>
				{organizationRoles.map((role) => (
					<option key={role} value={role}>
						{texts.roles[role]}
					</option>
				))}
			</select>
			<span role="status" className="sr-only">
				{setRole.isSuccess &&
					texts.members.roleChanged(member.name, member.role)}
			</span>
			{setRole.isError && (
				<p role="alert" className="mt-1 text-[13px] text-danger-ink">
					{texts.members.roleUnchanged}
				</p>
			)}
		</>
	)
}
