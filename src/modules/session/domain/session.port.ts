import type { ProjectId } from '#/shared/domain/identifiers'
import type { Session } from './session'

export interface SessionPort {
	current(signal?: AbortSignal): Promise<Session>
	openProject(project: ProjectId): Promise<void>
}
