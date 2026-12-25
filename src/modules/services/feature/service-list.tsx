import type { Project } from '#/modules/session/domain/session'
import { Loadable } from '#/shared/ui/loadable'
import { Page } from '#/shared/ui/page'
import { PageHeader } from '#/shared/ui/page-header'
import type { ServiceKind } from '../domain/service-kind'
import { useServices } from '../hooks/use-services'
import { texts } from '../texts'
import { CreateServiceLink } from '../ui/create-service-link'
import { ServiceGrid, ServiceGridSkeleton } from '../ui/service-grid'
import { ServicesSummary } from '../ui/services-summary'
import { DeletedServices } from './deleted-services'

interface ServiceListProps {
	readonly project: Project
	readonly kind: ServiceKind | undefined
}

export function ServiceList({ project, kind }: ServiceListProps) {
	const services = useServices(project.id)
	const shown = services.data?.filter(
		(service) => kind === undefined || service.kind === kind,
	)

	return (
		<Page>
			<PageHeader
				title={kind ? texts.kinds[kind].page : texts.allServices}
				description={shown && <ServicesSummary services={shown} />}
				action={<CreateServiceLink project={project.id} />}
			/>
			<Loadable
				source={{ ...services, data: shown }}
				texts={texts}
				skeleton={<ServiceGridSkeleton />}
			>
				{(loaded) => (
					<ServiceGrid
						project={project.id}
						services={loaded}
						emptyText={kind ? texts.emptyKind(kind) : texts.emptyProject}
						now={new Date(services.dataUpdatedAt)}
					/>
				)}
			</Loadable>
			<DeletedServices project={project} kind={kind} />
		</Page>
	)
}
