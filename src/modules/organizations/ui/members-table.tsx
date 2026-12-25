import type { ReactNode } from 'react'
import type { OrganizationMember } from '../domain/organization'
import { texts } from '../texts'

const heading = 'pb-2 text-left font-normal text-[13px] text-muted'

interface MembersTableProps {
	readonly members: readonly OrganizationMember[]
	readonly renderRole: (member: OrganizationMember) => ReactNode
	/** False when the members cannot be changed. */
	readonly renderAction: false | ((member: OrganizationMember) => ReactNode)
}

export function MembersTable({
	members,
	renderRole,
	renderAction,
}: MembersTableProps) {
	return (
		<table className="w-full table-fixed text-[14px]">
			<thead>
				<tr>
					<th scope="col" className={`${heading} sm:w-[32%]`}>
						{texts.members.name}
					</th>
					<th scope="col" className={`${heading} w-[37%] pr-3 sm:w-[22%]`}>
						{texts.members.role}
					</th>
					<th scope="col" className={`${heading} max-sm:hidden`}>
						{texts.members.rights}
					</th>
					{renderAction && (
						<th scope="col" className={`${heading} w-[72px]`}>
							<span className="sr-only">{texts.members.actions}</span>
						</th>
					)}
				</tr>
			</thead>
			<tbody>
				{members.map((member) => (
					<tr key={member.id} className="border-border border-y">
						<th
							scope="row"
							className="break-words py-2 pr-2 text-left font-medium"
						>
							{member.name}{' '}
							<span className="block font-normal text-[13px] text-muted sm:hidden">
								{texts.members.rightsOf[member.role]}
							</span>
						</th>
						<td className="py-2 pr-3">{renderRole(member)}</td>
						<td className="py-2 text-muted max-sm:hidden">
							{texts.members.rightsOf[member.role]}
						</td>
						{renderAction && (
							<td className="py-2 text-right">{renderAction(member)}</td>
						)}
					</tr>
				))}
			</tbody>
		</table>
	)
}
