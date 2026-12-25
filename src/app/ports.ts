import type { AuditPort } from '#/modules/audit/domain/audit.port'
import type { CatalogPort } from '#/modules/catalog/domain/catalog.port'
import type { OrganizationsPort } from '#/modules/organizations/domain/organizations.port'
import type { PlatformPort } from '#/modules/platform/domain/platform.port'
import type { QuotasPort } from '#/modules/quotas/domain/quotas.port'
import type { SandboxPort } from '#/modules/sandbox/domain/sandbox.port'
import type { ServicesPort } from '#/modules/services/domain/services.port'
import type { SessionPort } from '#/modules/session/domain/session.port'
import type { TeamsPort } from '#/modules/teams/domain/teams.port'

export interface Ports {
	readonly session: SessionPort
	readonly catalog: CatalogPort
	readonly services: ServicesPort
	readonly quotas: QuotasPort
	readonly organizations: OrganizationsPort
	readonly teams: TeamsPort
	readonly platform: PlatformPort
	readonly audit: AuditPort
	readonly sandbox?: SandboxPort
}
