import type {
	ProjectId,
	ServiceName,
	TeamId,
} from '#/shared/domain/identifiers'
import {
	noResources,
	parseResources,
	type ResourceKind,
	type Resources,
	resourceKinds,
	roundUp,
	subtractResources,
	sumResources,
} from '#/shared/domain/resources'

export interface Consumer {
	readonly project: ProjectId
	readonly service: ServiceName
	readonly resources: Resources
}

export interface Quota {
	readonly limit: Resources
	readonly used: Resources
	readonly consumers: readonly Consumer[]
}

export interface TeamQuota {
	readonly team: TeamId
	readonly quota: Quota
}

export function remaining({ limit, used }: Quota, kind: ResourceKind): number {
	return Math.max(0, limit[kind] - used[kind])
}

export function usedShare({ limit, used }: Quota, kind: ResourceKind): number {
	return limit[kind] === 0 ? 1 : Math.min(1, used[kind] / limit[kind])
}

/** `current` is what the service takes today: keeping or lowering it is always allowed. */
export function missing(
	{ limit, used }: Quota,
	added: Resources,
	kind: ResourceKind,
	current: Resources = noResources,
): number {
	return added[kind] <= current[kind]
		? 0
		: Math.max(0, used[kind] + added[kind] - limit[kind])
}

/** The part of the limit the addition takes, cut at the limit. */
export function addedShare(
	quota: Quota,
	added: Resources,
	kind: ResourceKind,
): number {
	const free = 1 - usedShare(quota, kind)
	return free === 0 ? 0 : Math.min(free, added[kind] / quota.limit[kind])
}

export function blockingResource(
	quota: Quota,
	added: Resources,
	current?: Resources,
): ResourceKind | undefined {
	return resourceKinds.find((kind) => missing(quota, added, kind, current) > 0)
}

export function largestConsumers(
	{ consumers }: Quota,
	kind: ResourceKind,
	count: number,
): readonly Consumer[] {
	return consumers
		.filter(({ resources }) => resources[kind] > 0)
		.toSorted(
			(a, b) =>
				b.resources[kind] - a.resources[kind] ||
				a.service.localeCompare(b.service),
		)
		.slice(0, count)
}

/** The quota as it was before this service, whether it is counted already or not. */
export function withoutService(
	quota: Quota,
	project: ProjectId,
	service: ServiceName,
): Quota {
	const counted = quota.consumers.find(
		(consumer) => consumer.project === project && consumer.service === service,
	)
	return counted
		? {
				...quota,
				used: subtractResources(quota.used, counted.resources),
				consumers: quota.consumers.filter((consumer) => consumer !== counted),
			}
		: quota
}

const nearLimitShare = 0.75

export function isNearLimit(quota: Quota, kind: ResourceKind): boolean {
	return quota.limit[kind] > 0 && usedShare(quota, kind) >= nearLimitShare
}

export function totalQuota(
	quotas: readonly Quota[],
): Pick<Quota, 'limit' | 'used'> {
	return {
		limit: sumResources(quotas.map(({ limit }) => limit)),
		used: sumResources(quotas.map(({ used }) => used)),
	}
}

/** What the platform has not granted to any team yet. */
export function toDistribute(
	capacity: Resources,
	quotas: readonly Quota[],
): Resources {
	const { limit: granted } = totalQuota(quotas)
	return {
		memory: Math.max(0, capacity.memory - granted.memory),
		cpu: Math.max(0, capacity.cpu - granted.cpu),
		storage: Math.max(0, capacity.storage - granted.storage),
	}
}

export interface Distribution {
	readonly used: Resources
	/** Granted to the teams, and still free in their quotas. */
	readonly granted: Resources
	readonly free: Resources
}

export function distributionOf(
	capacity: Resources,
	quotas: readonly Quota[],
): Distribution {
	const left = (kind: ResourceKind) =>
		quotas.reduce((sum, quota) => sum + remaining(quota, kind), 0)
	return {
		used: totalQuota(quotas).used,
		granted: {
			memory: left('memory'),
			cpu: left('cpu'),
			storage: left('storage'),
		},
		free: toDistribute(capacity, quotas),
	}
}

const limitSteps = parseResources({ memory: '4Gi', cpu: '2', storage: '100Gi' })

/** One step up or down, kept between what is used and what the platform can give. */
export function steppedLimit(
	{ limit, used }: Quota,
	free: Resources,
	from: number,
	kind: ResourceKind,
	direction: 1 | -1,
): number {
	const lowest = Math.min(limit[kind], roundUp(kind, used[kind]))
	const highest = limit[kind] + free[kind]
	return Math.max(
		lowest,
		Math.min(highest, from + direction * limitSteps[kind]),
	)
}

export type LimitProblem = 'below-usage' | 'beyond-capacity'

export class LimitRefused extends Error {
	readonly kind = 'limit-refused'
}

/** `free` is what the platform can still distribute. Keeping the current limit is always allowed. */
export function limitProblem(
	{ limit, used }: Quota,
	free: Resources,
	wanted: number,
	kind: ResourceKind,
): LimitProblem | undefined {
	if (wanted === limit[kind]) return undefined
	if (wanted < used[kind]) return 'below-usage'
	return wanted > limit[kind] + free[kind] ? 'beyond-capacity' : undefined
}

/** A new team starts small, within what is left to distribute. */
export function startingLimit(free: Resources): Resources {
	return {
		memory: Math.min(free.memory, smallTeam.memory),
		cpu: Math.min(free.cpu, smallTeam.cpu),
		storage: Math.min(free.storage, smallTeam.storage),
	}
}

const smallTeam = parseResources({
	memory: '16Gi',
	cpu: '8',
	storage: '200Gi',
})
