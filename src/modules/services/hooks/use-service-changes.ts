import { useMutation, useQueryClient } from '@tanstack/react-query'
import { usePorts } from '#/app/use-ports'
import { auditQueries } from '#/modules/audit/hooks/audit-queries'
import { quotasQueries } from '#/modules/quotas/hooks/quotas-queries'
import type { Project } from '#/modules/session/domain/session'
import type { ServiceName } from '#/shared/domain/identifiers'
import type { Resources } from '#/shared/domain/resources'
import type { Beneficiary, Grant } from '../domain/access'
import { type CreateService, QuotaExceeded } from '../domain/create-service'
import type { RestoreCopy } from '../domain/restore'
import type { ServicesPort } from '../domain/services.port'
import { servicesQueries } from './services-queries'

export function useCreateService(project: Project) {
	return useServiceChange(project, (services, request: CreateService) =>
		services.create(project.id, request),
	)
}

export function useGrantAccess(project: Project, name: ServiceName) {
	return useServiceChange(
		project,
		(services, grant: Pick<Grant, 'beneficiary' | 'role'>) =>
			services.grantAccess(project.id, name, grant),
	)
}

export function useRevokeAccess(project: Project, name: ServiceName) {
	return useServiceChange(project, (services, beneficiary: Beneficiary) =>
		services.revokeAccess(project.id, name, beneficiary),
	)
}

export function useResizeService(project: Project, name: ServiceName) {
	return useServiceChange(project, (services, resources: Resources) =>
		services.resize(project.id, name, resources),
	)
}

export function useRestoreBackup(project: Project, source: ServiceName) {
	return useServiceChange(project, (services, copy: RestoreCopy) =>
		services.restore(project.id, source, copy),
	)
}

export function useDeleteService(project: Project) {
	return useServiceChange(project, (services, name: ServiceName) =>
		services.delete(project.id, name),
	)
}

export function useRecoverService(project: Project) {
	const queryClient = useQueryClient()
	return useServiceChange(project, async (services, name: ServiceName) => {
		await services.recover(project.id, name)
		// The page of the service would first show the access it had before.
		queryClient.removeQueries(
			servicesQueries.details(services, project.id, name),
		)
	})
}

/** Each change can move the services, the quota and the journal. */
function useServiceChange<Request, Result>(
	{ id, team }: Project,
	change: (services: ServicesPort, request: Request) => Promise<Result>,
) {
	const { services, quotas } = usePorts()
	const queryClient = useQueryClient()
	const { queryKey: quotaKey } = quotasQueries.team(quotas, team.id)

	return useMutation({
		mutationFn: (request: Request) => change(services, request),
		onSuccess: () => {
			for (const queryKey of [
				servicesQueries.project(id),
				quotaKey,
				auditQueries.everything,
			])
				void queryClient.invalidateQueries({ queryKey })
		},
		onError: (error) => {
			if (error instanceof QuotaExceeded)
				void queryClient.invalidateQueries({ queryKey: quotaKey })
		},
	})
}
