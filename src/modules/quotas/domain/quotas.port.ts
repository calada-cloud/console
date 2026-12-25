import type { ServiceKind } from '#/modules/services/domain/service-kind'
import type { OrganizationId, TeamId } from '#/shared/domain/identifiers'
import type { Resources } from '#/shared/domain/resources'
import type { OrganizationQuota, Quota } from './quota'
import type { Rule, ServiceRuleMode } from './rules'

export interface QuotasPort {
	get(team: TeamId, signal?: AbortSignal): Promise<Quota>
	/** The quota of an organization, and of each of its teams. */
	ofOrganization(
		organization: OrganizationId,
		signal?: AbortSignal,
	): Promise<OrganizationQuota>
	/** For the infra team. */
	everyOrganization(signal?: AbortSignal): Promise<readonly OrganizationQuota[]>
	/** Within what the organization has left. */
	setLimit(team: TeamId, limit: Resources): Promise<void>
	/** Within what the platform has left. */
	setOrganizationLimit(
		organization: OrganizationId,
		limit: Resources,
	): Promise<void>
	rules(team: TeamId, signal?: AbortSignal): Promise<readonly Rule[]>
	setRule(
		team: TeamId,
		subject: ServiceKind,
		mode: ServiceRuleMode,
	): Promise<void>
}
