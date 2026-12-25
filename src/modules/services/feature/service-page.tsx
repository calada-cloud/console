import type { Project } from '#/modules/session/domain/session'
import type { ServiceName } from '#/shared/domain/identifiers'
import { Page } from '#/shared/ui/page'
import { Section } from '#/shared/ui/section'
import { useService } from '../hooks/use-services'
import { texts } from '../texts'
import { AccessTable } from '../ui/access-table'
import { ConnectCommand } from '../ui/connect-command'
import { ServiceHeading } from '../ui/service-heading'
import { ServiceWarnings } from '../ui/service-warnings'
import { Usage } from '../ui/usage'
import { DeleteService } from './delete-service'
import { GiveAccess } from './give-access'
import { ResizeService } from './resize-service'
import { RestoreBackup } from './restore-backup'

interface ServicePageProps {
	readonly project: Project
	readonly name: ServiceName
}

export function ServicePage({ project, name }: ServicePageProps) {
	const { data: details, dataUpdatedAt } = useService(project.id, name)
	const { service, measured, access, backups } = details

	return (
		<Page>
			<ServiceHeading
				details={details}
				action={<ResizeService project={project} service={service} />}
			/>
			<ServiceWarnings details={details} />
			<Usage reserved={service.resources} measured={measured} />
			{service.kind !== 'app' && (
				<Section title={texts.access.title} hint={texts.access.hint}>
					<div className="flex flex-col items-stretch gap-5">
						{service.kind === 'db' && <ConnectCommand service={name} />}
						<AccessTable access={access} now={new Date(dataUpdatedAt)} />
						<GiveAccess project={project} service={name} access={access} />
					</div>
				</Section>
			)}
			{service.kind === 'db' && (
				<RestoreBackup project={project} source={service} backups={backups} />
			)}
			<DeleteService project={project} details={details} />
		</Page>
	)
}
