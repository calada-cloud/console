import type { RefusalCount } from '#/modules/audit/domain/audit-entry'
import {
	isNearLimit,
	type Quota,
	type TeamQuota,
} from '#/modules/quotas/domain/quota'
import {
	availabilityOf,
	backupOf,
	diskAlertOf,
	type PlacedService,
} from '#/modules/services/domain/service'
import type { Team } from '#/modules/teams/domain/team'
import { type ResourceKind, resourceKinds } from '#/shared/domain/resources'
import type { Machine } from './platform'

export type WatchedItem =
	| { readonly reason: 'machine-offline'; readonly machine: string }
	| ({
			readonly reason: 'service-failed' | 'service-unknown' | 'not-backed-up'
	  } & PlacedService)
	| ({ readonly reason: 'disk'; readonly share: number } & PlacedService)
	| {
			readonly reason: 'quota'
			readonly team: Pick<Team, 'id' | 'name' | 'organization'>
			readonly quota: Quota
			readonly resource: ResourceKind
	  }
	| ({ readonly reason: 'refusals' } & RefusalCount)

export interface PlatformState {
	readonly machines: readonly Machine[]
	readonly services: readonly PlacedService[]
	readonly teams: readonly Team[]
	readonly quotas: readonly TeamQuota[]
	readonly refusals: RefusalCount
}

/** What the infra team has to look at, what is broken first. */
export function watchList({
	machines,
	services,
	teams,
	quotas,
	refusals,
}: PlatformState): readonly WatchedItem[] {
	const servicesIn = (state: 'failed' | 'unknown') =>
		services.filter(({ service }) => availabilityOf(service).state === state)

	return [
		...machines
			.filter(({ online }) => !online)
			.map(
				({ name }) => ({ reason: 'machine-offline', machine: name }) as const,
			),
		...servicesIn('failed').map(
			(placed) => ({ reason: 'service-failed', ...placed }) as const,
		),
		...servicesIn('unknown').map(
			(placed) => ({ reason: 'service-unknown', ...placed }) as const,
		),
		...services
			.filter(
				({ service }) =>
					service.kind === 'db' && backupOf(service).state === 'missing',
			)
			.map((placed) => ({ reason: 'not-backed-up', ...placed }) as const),
		...teams.flatMap((team) => {
			const quota = quotas.find(
				(candidate) => candidate.team === team.id,
			)?.quota
			return quota
				? resourceKinds
						.filter((resource) => isNearLimit(quota, resource))
						.map(
							(resource) =>
								({ reason: 'quota', team, quota, resource }) as const,
						)
				: []
		}),
		...services.flatMap((placed) => {
			const share = diskAlertOf(placed.service)
			return share === undefined
				? []
				: [{ reason: 'disk', share, ...placed } as const]
		}),
		...(refusals.access + refusals.limits > 0
			? [{ reason: 'refusals', ...refusals } as const]
			: []),
	]
}

export type Health =
	| { readonly state: 'working' }
	| {
			readonly state:
				| 'machines-offline'
				| 'services-failed'
				| 'services-unknown'
			readonly count: number
	  }

/** « Everything works » is said only when each machine and each service is known to work. */
export function healthOf({
	machines,
	services,
}: Pick<PlatformState, 'machines' | 'services'>): Health {
	const states = services.map(({ service }) => availabilityOf(service).state)
	const causes = [
		{
			state: 'machines-offline',
			count: machines.filter(({ online }) => !online).length,
		},
		{
			state: 'services-failed',
			count: states.filter((state) => state === 'failed').length,
		},
		{
			state: 'services-unknown',
			count: states.filter((state) => state === 'unknown').length,
		},
	] as const
	return causes.find(({ count }) => count > 0) ?? { state: 'working' }
}
