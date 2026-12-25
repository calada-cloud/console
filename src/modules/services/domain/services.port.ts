import type { ProjectId, ServiceName } from '#/shared/domain/identifiers'
import type { Resources } from '#/shared/domain/resources'
import type { Beneficiary, Grant } from './access'
import type { CreateService } from './create-service'
import type { DeletedService } from './deleted-service'
import type { RestoreCopy } from './restore'
import type { PlacedService, Service } from './service'
import type { ServiceDetails } from './service-details'

export interface ServicesPort {
	list(project: ProjectId, signal?: AbortSignal): Promise<readonly Service[]>
	/** The services of every project, for the infra team. */
	everywhere(signal?: AbortSignal): Promise<readonly PlacedService[]>
	get(
		project: ProjectId,
		name: ServiceName,
		signal?: AbortSignal,
	): Promise<ServiceDetails>
	create(project: ProjectId, request: CreateService): Promise<Service>
	grantAccess(
		project: ProjectId,
		name: ServiceName,
		grant: Pick<Grant, 'beneficiary' | 'role'>,
	): Promise<void>
	revokeAccess(
		project: ProjectId,
		name: ServiceName,
		beneficiary: Beneficiary,
	): Promise<void>
	resize(
		project: ProjectId,
		name: ServiceName,
		resources: Resources,
	): Promise<void>
	/** Creates a new database from a backup. The source stays as it is. */
	restore(
		project: ProjectId,
		source: ServiceName,
		copy: RestoreCopy,
	): Promise<Service>
	delete(project: ProjectId, name: ServiceName): Promise<void>
	/** The deleted services whose data still exists, the last deleted first. */
	listDeleted(
		project: ProjectId,
		signal?: AbortSignal,
	): Promise<readonly DeletedService[]>
	/** The service comes back with its data, but nobody has access to it. */
	recover(project: ProjectId, name: ServiceName): Promise<Service>
}
