import type { Maximum } from '#/modules/quotas/domain/rules'
import type { AccessRole } from '#/modules/services/domain/access'
import type { ServiceKind } from '#/modules/services/domain/service-kind'
import type { ServiceName } from '#/shared/domain/identifiers'

interface CommonEntry {
	readonly id: string
	readonly at: Date
	readonly actor: string
}

interface ServiceEntry extends CommonEntry {
	readonly service: ServiceName
}

export interface AccessGranted extends ServiceEntry {
	readonly action: 'access.grant'
	readonly beneficiary: string
	readonly role: AccessRole
}

export interface AccessRevoked extends ServiceEntry {
	readonly action: 'access.revoke'
	readonly beneficiary: string
}

export interface ServiceChanged extends ServiceEntry {
	readonly action:
		| `${ServiceKind}.${'create' | 'resize' | 'delete'}`
		| 'app.deploy'
		| 'db.restore'
}

/** An application or a person tried to use a service without the right to. */
export interface AccessRefused extends ServiceEntry {
	readonly action: 'access.refused'
	readonly role: AccessRole
}

/** Someone asked for more than the rules of the team allow. */
export interface MaximumExceeded extends CommonEntry {
	readonly action: 'limit.exceeded'
	readonly serviceKind: ServiceKind
	readonly maximum: Maximum
}

export interface TeamChanged extends CommonEntry {
	readonly action: 'team.create' | 'quota.update' | 'rules.update'
	readonly team: string
}

export interface MemberAdded extends CommonEntry {
	readonly action: 'member.add'
	readonly team: string
	readonly member: string
}

export type Refusal = AccessRefused | MaximumExceeded

export type AuditEntry =
	| AccessGranted
	| AccessRevoked
	| ServiceChanged
	| TeamChanged
	| MemberAdded
	| Refusal

export interface RefusalCount {
	readonly access: number
	readonly limits: number
}

export function isRefusal(entry: AuditEntry): entry is Refusal {
	return entry.action === 'access.refused' || entry.action === 'limit.exceeded'
}

export function countRefusals(
	entries: readonly AuditEntry[],
	since: Date,
): RefusalCount {
	const count = (action: Refusal['action']) =>
		entries.filter((entry) => entry.action === action && entry.at >= since)
			.length
	return { access: count('access.refused'), limits: count('limit.exceeded') }
}
