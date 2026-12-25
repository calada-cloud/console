import {
	useLatestActivity,
	useRefusals,
} from '#/modules/audit/hooks/use-recent-activity'
import { LatestActivity } from '#/modules/audit/ui/latest-activity'
import { useEveryOrganizationQuota } from '#/modules/quotas/hooks/use-quota'
import { useServicesEverywhere } from '#/modules/services/hooks/use-services'
import { useSession } from '#/modules/session/hooks/use-session'
import { useTeams } from '#/modules/teams/hooks/use-teams'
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
import { OrganizationsTable } from '../ui/organizations-table'
import { ServiceCounts } from '../ui/service-counts'
import { TeamsTable } from '../ui/teams-table'
import { WatchListCard } from '../ui/watch-list-card'

export function Overview() {
	const { organizations } = useSession()
	const platform = usePlatform()
	const teams = useTeams()
	const quotas = useEveryOrganizationQuota()
	const services = useServicesEverywhere()
	const refusals = useRefusals()
	const activity = useLatestActivity()

	const capacity = gather(
		[platform, quotas],
		platform.data &&
			quotas.data && {
				capacity: capacityOf(platform.data.machines),
				organizations: quotas.data,
			},
	)
	const teamQuotas = quotas.data?.flatMap((organization) => organization.teams)
	const teamRows = gather(
		[teams, quotas],
		teams.data &&
			teamQuotas &&
			teams.data.flatMap((team) =>
				teamQuotas
					.filter((candidate) => candidate.team === team.id)
					.map(({ quota }) => ({ team, quota })),
			),
	)
	const watched = gather(
		[platform, services, teams, quotas, refusals],
		platform.data &&
			services.data &&
			teams.data &&
			teamQuotas &&
			refusals.data && {
				teams: teams.data,
				items: watchList({
					machines: platform.data.machines,
					services: services.data,
					teams: teams.data,
					quotas: teamQuotas,
					refusals: refusals.data,
				}),
			},
	)
	const organizationRows = {
		...quotas,
		data: quotas.data?.flatMap((quota) =>
			organizations
				.filter(({ id }) => id === quota.organization)
				.map((organization) => ({ organization, quota })),
		),
	}
	const counts = [
		texts.organizationCount(organizations.length),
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
					<OrganizationsTable rows={organizationRows} />
					<TeamsTable rows={teamRows} />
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
