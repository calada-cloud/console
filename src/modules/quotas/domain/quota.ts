import type { ProjectId, ServiceName } from '#/shared/domain/identifiers'
import {
	noResources,
	type ResourceKind,
	type Resources,
	resourceKinds,
	subtractResources,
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
