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
	readonly role: 'read' | 'write' | 'admin'
}

export interface ServiceChanged extends CommonEntry {
	readonly action: 'db.create' | 'storage.create' | 'app.create' | 'app.deploy'
}

export type AuditEntry = AccessGranted | ServiceChanged
