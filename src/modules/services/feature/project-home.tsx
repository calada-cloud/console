import { useRecentActivity } from '#/modules/audit/hooks/use-recent-activity'
import { RecentActivity } from '#/modules/audit/ui/recent-activity'
import { useQuota } from '#/modules/quotas/hooks/use-quota'
import { QuotaOverview } from '#/modules/quotas/ui/quota-overview'
import type { Project } from '#/modules/session/domain/session'
import { useCanChangeServices } from '#/modules/session/hooks/use-session'
import { Loadable } from '#/shared/ui/loadable'
import { Page } from '#/shared/ui/page'
import { PageHeader } from '#/shared/ui/page-header'
import { Section } from '#/shared/ui/section'
import { useServices } from '../hooks/use-services'
import { texts } from '../texts'
import { CreateServiceLink } from '../ui/create-service-link'
import { ReadOnlyNotice } from '../ui/read-only-notice'
import { ServiceGrid, ServiceGridSkeleton } from '../ui/service-grid'
import { ServicesSummary } from '../ui/services-summary'

export function ProjectHome({ project }: { readonly project: Project }) {
	const canChange = useCanChangeServices(project)
	const services = useServices(project.id)
	const quota = useQuota(project.team.id)
	const activity = useRecentActivity(project.id)

	return (
		<Page>
			<PageHeader
				title={project.name}
				description={
					<>
						{texts.projectOf(project.team.name)}{' '}
						{services.data && <ServicesSummary services={services.data} />}
					</>
				}
				action={canChange && <CreateServiceLink project={project.id} />}
			/>
			{!canChange && <ReadOnlyNotice team={project.team.name} />}
			<Section {...texts.section}>
				<Loadable
					source={services}
					texts={texts}
					skeleton={<ServiceGridSkeleton />}
				>
					{(loaded) => (
						<ServiceGrid
							project={project.id}
							services={loaded}
							emptyText={texts.emptyProject(canChange)}
							now={new Date(services.dataUpdatedAt)}
						/>
					)}
				</Loadable>
			</Section>
			<QuotaOverview quota={quota} />
			<RecentActivity
				entries={activity}
				now={new Date(activity.dataUpdatedAt)}
			/>
		</Page>
	)
}
