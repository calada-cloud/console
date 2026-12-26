import type { Resources } from '#/shared/domain/resources'
import type { AccessState, Grant } from './access'
import type { Connection } from './connection'
import type { Service } from './service'

export interface ServiceDetails {
	readonly service: Service
	readonly createdBy: string
	/** Missing until the platform has measured the service. */
	readonly measured?: Resources
	readonly access: readonly Grant[]
	readonly accessState: AccessState
	/** Missing when nobody can open the service from their workstation. */
	readonly connection?: Connection
	/** The confirmed backups, oldest first. */
	readonly backups: readonly Date[]
	/** Set for a database only. */
	readonly version?: string
	/** How long a deleted service can be recovered. 0 when it cannot. */
	readonly retainDays: number
}

/** The platform still has something to say of the access that was given. */
export function awaitsAccess({
	access,
	accessState,
}: Pick<ServiceDetails, 'access' | 'accessState'>): boolean {
	return access.length > 0 && accessState !== 'confirmed'
}
