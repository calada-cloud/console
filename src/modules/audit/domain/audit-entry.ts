import type { AccessRole } from '#/modules/services/domain/access'
import type { ServiceKind } from '#/modules/services/domain/service-kind'
import type { ServiceName } from '#/shared/domain/identifiers'

interface CommonEntry {
	readonly id: string
	readonly at: Date
	readonly actor: string
	readonly service: ServiceName
}

export interface AccessGranted extends CommonEntry {
	readonly action: 'access.grant'
	readonly beneficiary: string
	readonly role: AccessRole
}

export interface AccessRevoked extends CommonEntry {
	readonly action: 'access.revoke'
	readonly beneficiary: string
}

export interface ServiceChanged extends CommonEntry {
	readonly action:
		| `${ServiceKind}.${'create' | 'resize' | 'delete'}`
		| 'app.deploy'
		| 'db.restore'
}

export type AuditEntry = AccessGranted | AccessRevoked | ServiceChanged
