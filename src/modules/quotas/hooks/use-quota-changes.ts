import {
	type QueryKey,
	useMutation,
	useQueryClient,
} from '@tanstack/react-query'
import { usePorts } from '#/app/use-ports'
import type { ServiceKind } from '#/modules/services/domain/service-kind'
import type { Team } from '#/modules/teams/domain/team'
import type { OrganizationId, TeamId } from '#/shared/domain/identifiers'
import type { Resources } from '#/shared/domain/resources'
import { LimitRefused } from '../domain/quota'
import type { ServiceRuleMode } from '../domain/rules'
import { quotasQueries } from './quotas-queries'

export type SetLimit = ReturnType<typeof useLimitChange>

/** What a team gets is no longer there for the others of its organization. */
export function useSetLimit({ id, organization }: Team): SetLimit {
	const { quotas } = usePorts()
	return useLimitChange(
		(limit) => quotas.setLimit(id, limit),
		[
			quotasQueries.team(quotas, id).queryKey,
			quotasQueries.ofOrganization(quotas, organization.id).queryKey,
			quotasQueries.everyOrganization(quotas).queryKey,
		],
	)
}

export function useSetOrganizationLimit(
	organization: OrganizationId,
): SetLimit {
	const { quotas } = usePorts()
	return useLimitChange(
		(limit) => quotas.setOrganizationLimit(organization, limit),
		[
			quotasQueries.ofOrganization(quotas, organization).queryKey,
			quotasQueries.everyOrganization(quotas).queryKey,
		],
	)
}

function useLimitChange(
	change: (limit: Resources) => Promise<void>,
	changedKeys: readonly QueryKey[],
) {
	const queryClient = useQueryClient()
	const refresh = () =>
		Promise.all(
			changedKeys.map((queryKey) =>
				queryClient.invalidateQueries({ queryKey }),
			),
		)

	return useMutation({
		mutationFn: change,
		onSuccess: refresh,
		onError: (error) => {
			if (error instanceof LimitRefused) void refresh()
		},
	})
}

export function useSetRule(team: TeamId, subject: ServiceKind) {
	const { quotas } = usePorts()
	const queryClient = useQueryClient()

	return useMutation({
		mutationFn: (mode: ServiceRuleMode) => quotas.setRule(team, subject, mode),
		onSuccess: () =>
			queryClient.invalidateQueries({
				queryKey: quotasQueries.rules(quotas, team).queryKey,
			}),
	})
}
