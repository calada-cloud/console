import type { ServiceName } from '#/shared/domain/identifiers'
import type { ServiceKind } from './service-kind'

/** A service whose data still exists. */
export interface DeletedService {
	readonly kind: ServiceKind
	readonly name: ServiceName
	readonly deletedAt: Date
	/** When its data will be erased. Missing when no date is confirmed. */
	readonly recoverableUntil?: Date
}
