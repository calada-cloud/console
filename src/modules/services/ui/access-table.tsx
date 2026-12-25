import type { ReactNode } from 'react'
import { formatMoment } from '#/shared/domain/moment'
import type { Grant } from '../domain/access'
import { texts } from '../texts'

interface AccessTableProps {
	readonly access: readonly Grant[]
	readonly now: Date
	/** Missing for someone who only reads. */
	readonly action: ((grant: Grant) => ReactNode) | undefined
}

const heading = 'pb-2 text-left font-normal text-[13px] text-muted'

export function AccessTable({ access, now, action }: AccessTableProps) {
	if (access.length === 0)
		return (
			<p className="squircle rounded-[14px] bg-tile p-4 text-[14px] text-soft">
				{texts.access.empty}
			</p>
		)

	return (
		<table className="w-full table-fixed text-[14px]">
			<thead>
				<tr>
					<th scope="col" className={`${heading} w-[34%] sm:w-[38%]`}>
						{texts.access.beneficiary}
					</th>
					<th scope="col" className={`${heading} px-3`}>
						{texts.access.role}
					</th>
					<th scope="col" className={heading}>
						{texts.access.lastUsed}
					</th>
					{action && (
						<th scope="col" className={`${heading} w-[72px]`}>
							<span className="sr-only">{texts.access.actions}</span>
						</th>
					)}
				</tr>
			</thead>
			<tbody>
				{access.map((grant) => {
					const { beneficiary, role, lastUsedAt } = grant
					const { kind, id, name } = beneficiary
					return (
						<tr key={`${kind}:${id}`} className="border-border border-y">
							<th
								scope="row"
								className="break-words py-1.5 text-left font-normal"
							>
								<span className="font-medium">{name}</span>{' '}
								<span className="text-muted">· {texts.access.kinds[kind]}</span>
							</th>
							<td className="px-3 py-1.5">{texts.access.roles[role]}</td>
							<td className="py-1.5 text-muted tabular-nums">
								{lastUsedAt
									? formatMoment(lastUsedAt, now)
									: texts.access.never}
							</td>
							{action && <td className="py-1.5 text-right">{action(grant)}</td>}
						</tr>
					)
				})}
			</tbody>
		</table>
	)
}
