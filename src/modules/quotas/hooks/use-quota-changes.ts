import { useMutation, useQueryClient } from '@tanstack/react-query'
import { usePorts } from '#/app/use-ports'
import type { ServiceKind } from '#/modules/services/domain/service-kind'
import type { TeamId } from '#/shared/domain/identifiers'
import type { Resources } from '#/shared/domain/resources'
import { LimitRefused } from '../domain/quota'
import type { ServiceRuleMode } from '../domain/rules'
import { quotasQueries } from './quotas-queries'

/** What a team gets is no longer there to distribute to the others. */
export function useSetLimit(team: TeamId) {
	const { quotas } = usePorts()
	const queryClient = useQueryClient()
	const refresh = () =>
		Promise.all(
			[quotasQueries.team(quotas, team), quotasQueries.everyTeam(quotas)].map(
				({ queryKey }) => queryClient.invalidateQueries({ queryKey }),
			),
		)

	return useMutation({
		mutationFn: (limit: Resources) => quotas.setLimit(team, limit),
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
