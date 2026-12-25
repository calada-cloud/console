import { Link } from '@tanstack/react-router'
import type { Organization } from '#/modules/organizations/domain/organization'
import {
	type OrganizationQuota,
	sharedOut,
} from '#/modules/quotas/domain/quota'
import { UsedOfLimit } from '#/modules/quotas/ui/used-of-limit'
import { resourceKinds } from '#/shared/domain/resources'
import { Card } from '#/shared/ui/card'
import { Loadable, type Loading } from '#/shared/ui/loadable'
import { Skeleton } from '#/shared/ui/skeleton'
import { texts } from '../texts'
import { cell, headerCell, row } from './table-styles'

interface OrganizationsTableProps {
	readonly rows: Loading<
		readonly {
			readonly organization: Organization
			readonly quota: OrganizationQuota
		}[]
	>
}

/** What each organization received, and how much of it its teams share. */
export function OrganizationsTable({ rows }: OrganizationsTableProps) {
	return (
		<Card title={texts.organizations.title} aside={texts.organizations.hint}>
			<Loadable
				source={rows}
				texts={texts.organizations}
				skeleton={<Skeleton className="mx-3.5 mb-3.5 h-[110px]" />}
			>
				{(loaded) => (
					<div className="overflow-x-auto">
						<table className="w-full min-w-[560px] tabular-nums">
							<thead>
								<tr className={row}>
									<th scope="col" className={`${headerCell} w-[25%]`}>
										{texts.organizations.organization}
									</th>
									<th scope="col" className={headerCell}>
										{texts.teams.title}
									</th>
									{resourceKinds.map((kind) => (
										<th
											key={kind}
											scope="col"
											className={`${headerCell} w-[21%]`}
										>
											{texts.units[kind]}
										</th>
									))}
								</tr>
							</thead>
							<tbody>
								{loaded.map(({ organization, quota }) => {
									const { limit, used } = sharedOut(quota)
									return (
										<tr key={organization.id} className={row}>
											<th scope="row" className={cell}>
												<Link
													to="/organizations/$organization"
													params={{ organization: organization.id }}
													className="block font-medium underline-offset-2 hover:underline"
												>
													{organization.name}
												</Link>
											</th>
											<td className={cell}>{quota.teams.length}</td>
											{resourceKinds.map((kind) => (
												<td key={kind} className={cell}>
													<UsedOfLimit
														kind={kind}
														used={used[kind]}
														limit={limit[kind]}
													/>
												</td>
											))}
										</tr>
									)
								})}
							</tbody>
						</table>
					</div>
				)}
			</Loadable>
		</Card>
	)
}
