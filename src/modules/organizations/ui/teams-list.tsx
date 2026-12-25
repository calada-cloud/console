import { Link } from '@tanstack/react-router'
import { texts as platformTexts } from '#/modules/platform/texts'
import {
	isNearLimit,
	type Quota,
	serviceCount,
} from '#/modules/quotas/domain/quota'
import { UsedOfLimit } from '#/modules/quotas/ui/used-of-limit'
import type { Team } from '#/modules/teams/domain/team'
import type { ProjectId } from '#/shared/domain/identifiers'
import { resourceKinds } from '#/shared/domain/resources'
import { texts } from '../texts'

export interface TeamRow {
	readonly team: Team
	readonly quota: Quota
}

interface TeamsListProps {
	readonly rows: readonly TeamRow[]
	/** For those who manage the organization, or own the team. */
	readonly canOpen: (team: Team) => boolean
	readonly reachableProjects: ReadonlySet<ProjectId>
}

const link =
	'underline decoration-border-strong underline-offset-2 hover:decoration-current'

export function TeamsList({
	rows,
	canOpen,
	reachableProjects,
}: TeamsListProps) {
	return (
		<ul className="border-border border-t">
			{rows.map(({ team, quota }) => (
				<li
					key={team.id}
					className="grid gap-x-7 gap-y-3 border-border border-b py-3.5 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]"
				>
					<div className="min-w-0">
						<h3 className="font-semibold text-[14px]">
							{canOpen(team) ? (
								<Link
									to="/organizations/$organization/teams/$team"
									params={{
										organization: team.organization.id,
										team: team.id,
									}}
									className={link}
								>
									{team.name}
								</Link>
							) : (
								team.name
							)}
						</h3>
						<p className="mt-0.5 text-[13px] text-muted">
							{texts.memberCount(team.members.length)},{' '}
							{texts.serviceCount(serviceCount(quota))}
						</p>
						<ul className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[13px]">
							{team.projects.map(({ id, name }) => (
								<li key={id}>
									{reachableProjects.has(id) ? (
										<Link
											to="/projects/$project"
											params={{ project: id }}
											className={link}
										>
											{name}
										</Link>
									) : (
										name
									)}
								</li>
							))}
						</ul>
					</div>
					<dl className="grid grid-cols-3 items-end gap-x-5 md:items-start">
						{resourceKinds.map((kind) => (
							<div key={kind} className="min-w-0">
								<dt className="mb-0.5 text-[12px] text-muted">
									{platformTexts.units[kind]}
								</dt>
								<dd>
									<UsedOfLimit
										kind={kind}
										used={quota.used[kind]}
										limit={quota.limit[kind]}
										attention={isNearLimit(quota, kind)}
									/>
								</dd>
							</div>
						))}
					</dl>
				</li>
			))}
		</ul>
	)
}
