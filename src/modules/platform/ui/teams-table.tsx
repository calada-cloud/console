import { Link } from '@tanstack/react-router'
import {
	isNearLimit,
	type Quota,
	totalQuota,
} from '#/modules/quotas/domain/quota'
import { UsedOfLimit } from '#/modules/quotas/ui/used-of-limit'
import type { Team } from '#/modules/teams/domain/team'
import type { TeamId } from '#/shared/domain/identifiers'
import { formatAmount, resourceKinds } from '#/shared/domain/resources'
import { Card, cardLink } from '#/shared/ui/card'
import { Loadable, type Loading } from '#/shared/ui/loadable'
import { Skeleton } from '#/shared/ui/skeleton'
import { texts } from '../texts'
import { cell, headerCell, row } from './table-styles'

export interface TeamRow {
	readonly team: Team
	readonly quota: Quota
}

interface TeamsTableProps {
	readonly rows: Loading<readonly TeamRow[]>
	/** The team that « Gérer les quotas » opens. */
	readonly currentTeam: TeamId
}

export function TeamsTable({ rows, currentTeam }: TeamsTableProps) {
	return (
		<Card
			title={texts.teams.title}
			aside={
				<Link
					to="/infra/teams/$team"
					params={{ team: currentTeam }}
					className={cardLink}
				>
					{texts.teams.manage}
				</Link>
			}
		>
			<Loadable
				source={rows}
				texts={texts.teams}
				skeleton={<Skeleton className="mx-3.5 mb-3.5 h-[230px]" />}
			>
				{(loaded) => (
					<div className="overflow-x-auto">
						<table className="w-full min-w-[660px] tabular-nums">
							<thead>
								<tr className={row}>
									<th scope="col" className={`${headerCell} w-[19%]`}>
										{texts.teams.team}
									</th>
									<th scope="col" className={headerCell}>
										{texts.teams.members}
									</th>
									<th scope="col" className={headerCell}>
										{texts.teams.services}
									</th>
									{resourceKinds.map((kind) => (
										<th
											key={kind}
											scope="col"
											className={`${headerCell} w-[19%]`}
										>
											{texts.units[kind]}
										</th>
									))}
								</tr>
							</thead>
							<tbody>
								{loaded.map(({ team, quota }) => (
									<tr key={team.id} className={row}>
										<th scope="row" className={cell}>
											<Link
												to="/infra/teams/$team"
												params={{ team: team.id }}
												className="block font-medium underline-offset-2 hover:underline"
											>
												{team.name}
											</Link>
											<span className="text-[12px] text-muted">
												{team.organization.name}
											</span>
										</th>
										<td className={cell}>{team.members.length}</td>
										<td className={cell}>{quota.consumers.length}</td>
										{resourceKinds.map((kind) => (
											<td key={kind} className={cell}>
												<UsedOfLimit
													kind={kind}
													used={quota.used[kind]}
													limit={quota.limit[kind]}
													attention={isNearLimit(quota, kind)}
												/>
											</td>
										))}
									</tr>
								))}
							</tbody>
							<tfoot>
								<TotalRow rows={loaded} />
							</tfoot>
						</table>
					</div>
				)}
			</Loadable>
		</Card>
	)
}

function TotalRow({ rows }: { readonly rows: readonly TeamRow[] }) {
	const { used, limit } = totalQuota(rows.map(({ quota }) => quota))
	const count = (countIn: (row: TeamRow) => number) =>
		rows.reduce((sum, current) => sum + countIn(current), 0)
	const strong = `${cell} font-semibold`

	return (
		<tr className={`${row} bg-rail`}>
			<th scope="row" className={strong}>
				{texts.teams.total}
			</th>
			<td className={strong}>{count(({ team }) => team.members.length)}</td>
			<td className={strong}>{count(({ quota }) => quota.consumers.length)}</td>
			{resourceKinds.map((kind) => (
				<td key={kind} className={strong}>
					{formatAmount(kind, used[kind])} / {formatAmount(kind, limit[kind])}
				</td>
			))}
		</tr>
	)
}
