import type { AuditPort } from '#/modules/audit/domain/audit.port'
import type { CatalogPort } from '#/modules/catalog/domain/catalog.port'
import type { QuotasPort } from '#/modules/quotas/domain/quotas.port'
import type { SandboxPort } from '#/modules/sandbox/domain/sandbox.port'
import type { ServicesPort } from '#/modules/services/domain/services.port'
import type { SessionPort } from '#/modules/session/domain/session.port'

export interface Ports {
	readonly session: SessionPort
	readonly catalog: CatalogPort
	readonly services: ServicesPort
	readonly quotas: QuotasPort
	readonly audit: AuditPort
	readonly sandbox?: SandboxPort
}
