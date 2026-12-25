import type { ProjectId } from '#/shared/domain/identifiers'
import type { Service } from './service'

export interface ServicesPort {
	list(project: ProjectId, signal?: AbortSignal): Promise<readonly Service[]>
}
