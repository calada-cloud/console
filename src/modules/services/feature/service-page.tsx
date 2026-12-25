import type { Project } from '#/modules/session/domain/session'
import { useCanChangeServices } from '#/modules/session/hooks/use-session'
import type { ServiceName } from '#/shared/domain/identifiers'
import { Page } from '#/shared/ui/page'
import { useService } from '../hooks/use-services'
import { ReadOnlyNotice } from '../ui/read-only-notice'
import { ServiceHeading } from '../ui/service-heading'
import { ServiceWarnings } from '../ui/service-warnings'
import { Usage } from '../ui/usage'
import { DeleteService } from './delete-service'
import { ResizeService } from './resize-service'
import { RestoreBackup } from './restore-backup'
import { ServiceAccess } from './service-access'

interface ServicePageProps {
	readonly project: Project
	readonly name: ServiceName
}

export function ServicePage({ project, name }: ServicePageProps) {
	const { data: details, dataUpdatedAt } = useService(project.id, name)
	const canChange = useCanChangeServices(project)
	const { service, measured, access, backups } = details

	return (
		<Page>
			<ServiceHeading
				details={details}
				action={
					canChange && <ResizeService project={project} service={service} />
				}
			/>
			{!canChange && <ReadOnlyNotice team={project.team.name} />}
			<ServiceWarnings details={details} />
			<Usage reserved={service.resources} measured={measured} />
			{service.kind !== 'app' && (
				<ServiceAccess
					project={project}
					service={service}
					access={access}
					canChange={canChange}
					now={new Date(dataUpdatedAt)}
				/>
			)}
			{canChange && service.kind === 'db' && (
				<RestoreBackup project={project} source={service} backups={backups} />
			)}
			{canChange && <DeleteService project={project} details={details} />}
		</Page>
	)
}
