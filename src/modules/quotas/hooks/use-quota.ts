import { useQueries, useQuery } from '@tanstack/react-query'
import { usePorts } from '#/app/use-ports'
import type { OrganizationId, TeamId } from '#/shared/domain/identifiers'
import type { Quota } from '../domain/quota'
import { quotasQueries } from './quotas-queries'

export function useQuota(team: TeamId) {
	return useQuery(quotasQueries.team(usePorts().quotas, team))
}

/** For the parts of the console that stay when no project is open. */
export function useOpenQuota(team: TeamId | undefined): Quota | undefined {
	const { quotas } = usePorts()
	const [quota] = useQueries({
		queries: (team ? [team] : []).map((id) => quotasQueries.team(quotas, id)),
	})
	return quota?.data
}

export function useOrganizationQuota(organization: OrganizationId) {
	return useQuery(quotasQueries.ofOrganization(usePorts().quotas, organization))
}

export function useEveryOrganizationQuota() {
	return useQuery(quotasQueries.everyOrganization(usePorts().quotas))
}

export function useRules(team: TeamId) {
	return useQuery(quotasQueries.rules(usePorts().quotas, team))
}
