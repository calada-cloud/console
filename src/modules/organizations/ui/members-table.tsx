import type { ReactNode } from 'react'
import type { Person } from '../domain/people'
import { texts } from '../texts'

const heading = 'pb-2 text-left font-normal text-[13px] text-muted'

interface MembersTableProps<Member extends Person> {
	readonly members: readonly Member[]
	readonly rightsOf: (member: Member) => string
	readonly renderRole: (member: Member) => ReactNode
	/** False when the members cannot be changed. */
	readonly renderAction: false | ((member: Member) => ReactNode)
}

export function MembersTable<Member extends Person>({
	members,
	rightsOf,
	renderRole,
	renderAction,
}: MembersTableProps<Member>) {
	return (
		<table className="w-full table-fixed text-[14px]">
			<thead>
				<tr>
					<th scope="col" className={`${heading} sm:w-[32%]`}>
						{texts.members.name}
					</th>
					<th
						scope="col"
						className={`${heading} pr-3 sm:w-[22%] ${renderAction ? 'w-[37%]' : 'w-[156px]'}`}
					>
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
								{rightsOf(member)}
							</span>
						</th>
						<td className="py-2 pr-3">{renderRole(member)}</td>
						<td className="py-2 text-muted max-sm:hidden">
							{rightsOf(member)}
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
