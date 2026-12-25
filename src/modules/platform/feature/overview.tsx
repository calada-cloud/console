import {
	useLatestActivity,
	useRefusals,
} from '#/modules/audit/hooks/use-recent-activity'
import { LatestActivity } from '#/modules/audit/ui/latest-activity'
import { useEveryQuota } from '#/modules/quotas/hooks/use-quota'
import { useServicesEverywhere } from '#/modules/services/hooks/use-services'
import { useTeams } from '#/modules/teams/hooks/use-teams'
import type { TeamId } from '#/shared/domain/identifiers'
import { gather } from '#/shared/ui/loadable'
import { Page } from '#/shared/ui/page'
import { PageHeader } from '#/shared/ui/page-header'
import { capacityOf } from '../domain/platform'
import { healthOf, watchList } from '../domain/watch-list'
import { usePlatform } from '../hooks/use-platform'
import { texts } from '../texts'
import { CapacityCards } from '../ui/capacity-cards'
import { HealthStatus } from '../ui/health-status'
import { MachinesTable } from '../ui/machines-table'
import { MemoryTrend } from '../ui/memory-trend'
import { ServiceCounts } from '../ui/service-counts'
import { TeamsTable } from '../ui/teams-table'
import { WatchListCard } from '../ui/watch-list-card'

export function Overview({ currentTeam }: { readonly currentTeam: TeamId }) {
	const platform = usePlatform()
	const teams = useTeams()
	const quotas = useEveryQuota()
	const services = useServicesEverywhere()
	const refusals = useRefusals()
	const activity = useLatestActivity()

	const capacity = gather(
		[platform, quotas],
		platform.data &&
			quotas.data && {
				capacity: capacityOf(platform.data.machines),
				quotas: quotas.data.map(({ quota }) => quota),
			},
	)
	const teamRows = gather(
		[teams, quotas],
		teams.data &&
			quotas.data &&
			teams.data.flatMap((team) =>
				quotas.data
					.filter((candidate) => candidate.team === team.id)
					.map(({ quota }) => ({ team, quota })),
			),
	)
	const watched = gather(
		[platform, services, teams, quotas, refusals],
		platform.data &&
			services.data &&
			teams.data &&
			quotas.data &&
			refusals.data && {
				teams: teams.data,
				items: watchList({
					machines: platform.data.machines,
					services: services.data,
					teams: teams.data,
					quotas: quotas.data,
					refusals: refusals.data,
				}),
			},
	)
	const counts = [
		teams.data && texts.teamCount(teams.data.length),
		services.data && texts.serviceCount(services.data.length),
		platform.data && texts.machineCount(platform.data.machines.length),
	].filter(Boolean)

	return (
		<Page density="dense">
			<div className="mb-2">
				<PageHeader
					title={texts.title}
					description={counts.length > 0 ? `${counts.join(', ')}.` : '\u00a0'}
					action={
						platform.data &&
						services.data && (
							<HealthStatus
								health={healthOf({
									machines: platform.data.machines,
									services: services.data,
								})}
							/>
						)
					}
				/>
			</div>
			<CapacityCards source={capacity} />
			<div className="grid items-start gap-3 xl:grid-cols-[minmax(0,1fr)_380px]">
				<div className="grid min-w-0 gap-3">
					<TeamsTable rows={teamRows} currentTeam={currentTeam} />
					<MachinesTable
						machines={{ ...platform, data: platform.data?.machines }}
					/>
				</div>
				<div className="grid min-w-0 gap-3">
					<WatchListCard source={watched} />
					<MemoryTrend
						history={{ ...platform, data: platform.data?.memoryHistory }}
					/>
					<ServiceCounts services={services} />
					<LatestActivity
						entries={activity}
						now={new Date(activity.dataUpdatedAt)}
					/>
				</div>
			</div>
		</Page>
	)
}
