import type { ProjectId } from '#/shared/domain/identifiers'
import type { CreateService } from './create-service'
import type { Service } from './service'

export interface ServicesPort {
	list(project: ProjectId, signal?: AbortSignal): Promise<readonly Service[]>
	create(project: ProjectId, request: CreateService): Promise<Service>
}
