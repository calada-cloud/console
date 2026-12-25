import type { Project } from '#/modules/session/domain/session'
import { Loadable } from '#/shared/ui/loadable'
import { Section } from '#/shared/ui/section'
import type { ServiceKind } from '../domain/service-kind'
import { useDeletedServices } from '../hooks/use-services'
import { texts } from '../texts'
import { DeletedServicesList } from '../ui/deleted-services-list'
import { RecoverService } from './recover-service'

interface DeletedServicesProps {
	readonly project: Project
	readonly kind: ServiceKind | undefined
	readonly canRecover: boolean
}

/** Takes no room until there is something to recover, or to load again. */
export function DeletedServices({
	project,
	kind,
	canRecover,
}: DeletedServicesProps) {
	const deleted = useDeletedServices(project.id)
	const shown = deleted.data?.filter(
		(service) => kind === undefined || service.kind === kind,
	)
	if (shown ? shown.length === 0 : !deleted.isError) return null

	return (
		<Section title={texts.deleted.title} hint={texts.deleted.hint}>
			<Loadable
				source={{ ...deleted, data: shown }}
				texts={texts.deleted}
				skeleton={null}
			>
				{(services) => (
					<DeletedServicesList
						services={services}
						action={({ name }) =>
							canRecover && <RecoverService project={project} name={name} />
						}
					/>
				)}
			</Loadable>
		</Section>
	)
}
