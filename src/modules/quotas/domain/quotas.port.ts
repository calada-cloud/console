import type { TeamId } from '#/shared/domain/identifiers'
import type { Quota } from './quota'

export interface QuotasPort {
	get(team: TeamId, signal?: AbortSignal): Promise<Quota>
}
