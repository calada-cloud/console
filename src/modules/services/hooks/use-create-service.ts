import { useMutation, useQueryClient } from '@tanstack/react-query'
import { usePorts } from '#/app/use-ports'
import { auditQueries } from '#/modules/audit/hooks/audit-queries'
import { quotasQueries } from '#/modules/quotas/hooks/quotas-queries'
import type { Project } from '#/modules/session/domain/session'
import { type CreateService, QuotaExceeded } from '../domain/create-service'
import { servicesQueries } from './services-queries'

export function useCreateService({ id, team }: Project) {
	const { services, quotas, audit } = usePorts()
	const queryClient = useQueryClient()
	const { queryKey: quotaKey } = quotasQueries.team(quotas, team.id)

	return useMutation({
		mutationFn: (request: CreateService) => services.create(id, request),
		onSuccess: () => {
			for (const queryKey of [
				servicesQueries.list(services, id).queryKey,
				quotaKey,
				auditQueries.recent(audit, id).queryKey,
			])
				void queryClient.invalidateQueries({ queryKey })
		},
		onError: (error) => {
			if (error instanceof QuotaExceeded)
				void queryClient.invalidateQueries({ queryKey: quotaKey })
		},
	})
}
