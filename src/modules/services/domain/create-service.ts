import type { ServiceName } from '#/shared/domain/identifiers'
import type { Resources } from '#/shared/domain/resources'
import type { ServiceKind } from './service-kind'

export interface CreateService {
	readonly kind: ServiceKind
	readonly name: ServiceName
	readonly resources: Resources
	/** The values of the catalog fields, by field id. */
	readonly settings: Readonly<Record<string, string | boolean>>
}

export class NameTaken extends Error {
	readonly kind = 'name-taken'

	/** A deleted service keeps its name as long as its data exists. */
	constructor(readonly by: 'service' | 'deleted-service') {
		super()
	}
}

export class QuotaExceeded extends Error {
	readonly kind = 'quota-exceeded'
}
