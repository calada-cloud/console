import type { ServiceKind } from '#/modules/services/domain/service-kind'
import type { TeamId } from '#/shared/domain/identifiers'
import type { Resources } from '#/shared/domain/resources'
import type { Quota, TeamQuota } from './quota'
import type { Rule, ServiceRuleMode } from './rules'

export interface QuotasPort {
	get(team: TeamId, signal?: AbortSignal): Promise<Quota>
	/** The quota of every team, for the infra team. */
	everyTeam(signal?: AbortSignal): Promise<readonly TeamQuota[]>
	setLimit(team: TeamId, limit: Resources): Promise<void>
	rules(team: TeamId, signal?: AbortSignal): Promise<readonly Rule[]>
	setRule(
		team: TeamId,
		subject: ServiceKind,
		mode: ServiceRuleMode,
	): Promise<void>
}
