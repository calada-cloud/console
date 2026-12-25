import type { TeamId } from '#/shared/domain/identifiers'
import type { Member } from './member'

export interface TeamsPort {
	members(team: TeamId, signal?: AbortSignal): Promise<readonly Member[]>
}
