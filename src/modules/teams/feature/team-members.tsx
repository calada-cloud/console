import { useRef, useState } from 'react'
import { MembersTable } from '#/modules/organizations/ui/members-table'
import { RoleSelect } from '#/modules/organizations/ui/role-select'
import { useSession } from '#/modules/session/hooks/use-session'
import { Section } from '#/shared/ui/section'
import {
	isLedOnlyBy,
	type Member,
	memberRoles,
	type Team,
} from '../domain/team'
import { useSetTeamRole } from '../hooks/use-teams'
import { texts } from '../texts'
import { AddMember } from './add-member'
import { RemoveMember } from './remove-member'

interface TeamMembersProps {
	readonly team: Team
	readonly manages: boolean
}

export function TeamMembers({ team, manages }: TeamMembersProps) {
	const { user } = useSession()
	const { name, members } = team
	const addMember = useRef<HTMLButtonElement>(null)
	const [done, setDone] = useState('')
	const onlyOwner = members.find((member) => isLedOnlyBy(team, member))
	/** An owner of the team would lock themselves out, not someone who manages the organization. */
	const canChange = (member: Member) =>
		member !== onlyOwner && (manages || member.id !== user.id)

	return (
		<Section
			title={texts.members.title}
			action={
				<AddMember
					ref={addMember}
					team={team}
					onAdded={(person) => setDone(texts.add.done(person.name, name))}
				/>
			}
		>
			<p role="status" className="sr-only">
				{done}
			</p>
			<MembersTable
				members={members}
				rightsOf={({ role }) => texts.members.rightsOf[role]}
				renderRole={(member) =>
					canChange(member) ? (
						<TeamRole team={team} member={member} />
					) : (
						texts.roles[member.role]
					)
				}
				renderAction={(member) =>
					canChange(member) && (
						<RemoveMember
							team={team}
							member={member}
							onRemoved={() => {
								setDone(texts.remove.done(member.name, name))
								return addMember.current
							}}
						/>
					)
				}
			/>
			{onlyOwner && (
				<p className="mt-3 text-[13px] text-muted">
					{texts.members.onlyOwner(onlyOwner.name)}
				</p>
			)}
		</Section>
	)
}

function TeamRole({
	team,
	member,
}: {
	readonly team: Team
	readonly member: Member
}) {
	const setRole = useSetTeamRole(team)
	return (
		<RoleSelect
			person={member.name}
			role={
				setRole.isPending && setRole.variables
					? setRole.variables.role
					: member.role
			}
			roles={memberRoles}
			labels={texts.roles}
			change={setRole}
			onChange={(role) => setRole.mutate({ person: member.id, role })}
		/>
	)
}
