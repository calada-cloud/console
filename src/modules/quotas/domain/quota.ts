import type { ResourceKind, Resources } from '#/shared/domain/resources'

export interface Quota {
	readonly limit: Resources
	readonly used: Resources
}

export function remaining({ limit, used }: Quota, kind: ResourceKind): number {
	return Math.max(0, limit[kind] - used[kind])
}

export function usedShare({ limit, used }: Quota, kind: ResourceKind): number {
	return limit[kind] === 0 ? 1 : Math.min(1, used[kind] / limit[kind])
}
