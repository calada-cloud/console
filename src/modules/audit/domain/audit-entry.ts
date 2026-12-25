import type {
	Organization,
	OrganizationRole,
} from '#/modules/organizations/domain/organization'
import type { Maximum } from '#/modules/quotas/domain/rules'
import type { AccessRole } from '#/modules/services/domain/access'
import type { ServiceKind } from '#/modules/services/domain/service-kind'
import type { MemberRole } from '#/modules/teams/domain/team'
import type { ServiceName } from '#/shared/domain/identifiers'

export interface Actor {
	readonly name: string
	readonly kind: 'person' | 'application' | 'platform'
}

export interface Origin {
	readonly address: string
	readonly via: 'console' | 'command' | 'application' | 'platform'
}

interface Envelope {
	readonly id: string
	readonly at: Date
	readonly actor: Actor
	readonly organization: Organization
	/** The name of the team, missing when the entry is about the organization. */
	readonly team?: string
	readonly origin: Origin
}

interface OnService {
	readonly service: ServiceName
}

interface Allowed {
	readonly outcome: 'allowed'
}

export interface AccessGranted extends OnService, Allowed {
	readonly action: 'access.grant'
	readonly beneficiary: string
	readonly role: AccessRole
}

export interface AccessRevoked extends OnService, Allowed {
	readonly action: 'access.revoke'
	readonly beneficiary: string
}

export interface ServiceChanged extends OnService, Allowed {
	readonly action:
		| `${ServiceKind}.${'create' | 'resize' | 'delete' | 'recover'}`
		| 'app.deploy'
		| 'app.restart'
		| 'db.restore'
}

export interface DeployFailed extends OnService {
	readonly action: 'app.deploy'
	readonly outcome: 'failed'
}

interface OnTeam {
	readonly team: string
}

export interface TeamChanged extends OnTeam, Allowed {
	readonly action:
		| 'team.create'
		| 'team.delete'
		| 'quota.update'
		| 'rule.update'
}

export interface MemberSet extends OnTeam, Allowed {
	readonly action: 'member.set'
	readonly member: string
	readonly role: MemberRole
	/** Missing for someone who joins. */
	readonly previousRole?: MemberRole
}

export interface MemberRemoved extends OnTeam, Allowed {
	readonly action: 'member.remove'
	readonly member: string
}

export interface OrganizationChanged extends Allowed {
	readonly action:
		| 'organization.create'
		| 'organization_quota.update'
		| 'organization.delete'
}

export interface OrganizationRenamed extends Allowed {
	readonly action: 'organization.update'
	readonly previousName: string
}

export interface OrganizationMemberSet extends Allowed {
	readonly action: 'organization_member.set'
	readonly member: string
	readonly role: OrganizationRole
	/** Missing for someone who joins. */
	readonly previousRole?: OrganizationRole
}

/** The teams they leave and the accesses they lose have their own entries. */
export interface OrganizationMemberRemoved extends Allowed {
	readonly action: 'organization_member.remove'
	readonly member: string
}

export interface DataUsed extends OnService, Allowed {
	readonly action: 'db.connect' | 'storage.read' | 'storage.write'
}

export interface BackedUp extends OnService, Allowed {
	readonly action: 'system.backup'
}

/** An application or a person tried to use a service without the right to. */
export interface AccessRefused extends OnService {
	readonly action: DataUsed['action'] | 'db.write'
	readonly outcome: 'refused'
	readonly reason: 'access'
	readonly role: AccessRole
}

/** Someone asked for more than the rules of the team allow. */
export interface MaximumExceeded extends OnService {
	readonly action: `${ServiceKind}.${'create' | 'resize'}`
	readonly outcome: 'refused'
	readonly reason: 'maximum'
	readonly serviceKind: ServiceKind
	readonly maximum: Maximum
}

export type Refusal = AccessRefused | MaximumExceeded

export type AuditEvent =
	| AccessGranted
	| AccessRevoked
	| ServiceChanged
	| DeployFailed
	| TeamChanged
	| MemberSet
	| MemberRemoved
	| OrganizationChanged
	| OrganizationRenamed
	| OrganizationMemberSet
	| OrganizationMemberRemoved
	| DataUsed
	| BackedUp
	| Refusal

export type AuditEntry = Envelope & AuditEvent

export const severities = ['info', 'attention', 'error'] as const

export type Severity = (typeof severities)[number]

export function severityOf({ outcome }: AuditEvent): Severity {
	switch (outcome) {
		case 'allowed':
			return 'info'
		case 'refused':
			return 'attention'
		case 'failed':
			return 'error'
	}
}

export const categories = ['administration', 'data', 'system'] as const

export type Category = (typeof categories)[number]

export function categoryOf({ action }: AuditEvent): Category {
	switch (action) {
		case 'system.backup':
			return 'system'
		case 'db.connect':
		case 'db.write':
		case 'storage.read':
		case 'storage.write':
			return 'data'
		default:
			return 'administration'
	}
}

export function resourceOf(entry: AuditEntry): string {
	return 'service' in entry
		? entry.service
		: (entry.team ?? entry.organization.name)
}

export interface RefusalCount {
	readonly access: number
	readonly limits: number
}

export function countRefusals(
	entries: readonly AuditEntry[],
	since: Date,
): RefusalCount {
	const count = (reason: Refusal['reason']) =>
		entries.filter(
			(entry) =>
				entry.outcome === 'refused' &&
				entry.reason === reason &&
				entry.at >= since,
		).length
	return { access: count('access'), limits: count('maximum') }
}
