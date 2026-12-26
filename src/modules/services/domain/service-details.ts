import type { Resources } from '#/shared/domain/resources'
import type { Grant } from './access'
import type { Connection } from './connection'
import type { Service } from './service'

export interface ServiceDetails {
	readonly service: Service
	readonly createdBy: string
	/** Missing until the platform has measured the service. */
	readonly measured?: Resources
	readonly access: readonly Grant[]
	/** Whether the platform confirms that the access has an effect. */
	readonly accessInForce: boolean
	/** Missing when nobody can open the service from their workstation. */
	readonly connection?: Connection
	/** The confirmed backups, oldest first. */
	readonly backups: readonly Date[]
	/** Set for a database only. */
	readonly version?: string
	/** How long a deleted service can be recovered. 0 when it cannot. */
	readonly retainDays: number
}
