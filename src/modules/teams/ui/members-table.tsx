import type { Member } from '../domain/team'
import { texts } from '../texts'

const heading = 'pb-2 text-left font-normal text-[13px] text-muted'

export function MembersTable({
	members,
}: {
	readonly members: readonly Member[]
}) {
	return (
		<table className="w-full table-fixed text-[14px]">
			<thead>
				<tr>
					<th scope="col" className={`${heading} w-[31%] sm:w-[35%]`}>
						{texts.members.name}
					</th>
					<th scope="col" className={`${heading} w-[33%] pr-2 sm:w-[22%]`}>
						{texts.members.role}
					</th>
					<th scope="col" className={heading}>
						{texts.members.rights}
					</th>
				</tr>
			</thead>
			<tbody>
				{members.map(({ id, name, title, role }) => (
					<tr key={id} className="border-border border-y">
						<th
							scope="row"
							className="break-words py-2 pr-2 text-left font-medium"
						>
							{name}
						</th>
						<td className="break-words py-2 pr-2">{title}</td>
						<td className="py-2 text-muted">{texts.members.rightsOf[role]}</td>
					</tr>
				))}
			</tbody>
		</table>
	)
}
