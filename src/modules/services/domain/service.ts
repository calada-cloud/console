import type { ProjectId, ServiceName } from '#/shared/domain/identifiers'
import type { Resources } from '#/shared/domain/resources'
import type { ServiceKind } from './service-kind'

export interface Condition {
	readonly type: 'Ready' | 'Accepted' | 'BackedUp'
	readonly status: 'True' | 'False' | 'Unknown'
	readonly reason: string
	readonly message: string
}

interface CommonService {
	readonly name: ServiceName
	readonly resources: Resources
	readonly usage: Pick<Resources, 'storage'>
	readonly conditions: readonly Condition[]
}

export interface Database extends CommonService {
	readonly kind: 'db'
	readonly lastBackupAt?: Date
}

export interface FileStorage extends CommonService {
	readonly kind: 'storage'
	readonly fileCount: number
}

export interface Application extends CommonService {
	readonly kind: 'app'
	readonly publicHost?: string
}

export type Service = Database | FileStorage | Application

export interface PlacedService {
	readonly project: ProjectId
	readonly service: Service
}

export type Availability =
	| { readonly state: 'online' | 'starting' | 'unknown' }
	| { readonly state: 'failed'; readonly message: string }

export type Backup =
	| { readonly state: 'done'; readonly at: Date }
	| { readonly state: 'missing' | 'unconfirmed' }

const diskAlertShare = 0.8

export function availabilityOf(service: Service): Availability {
	const ready = conditionOf(service, 'Ready')
	if (ready?.status === 'True') return { state: 'online' }
	if (ready?.status !== 'False') return { state: 'unknown' }
	return ready.reason === 'Starting'
		? { state: 'starting' }
		: { state: 'failed', message: ready.message }
}

export function refusalOf(service: Service): string | undefined {
	const accepted = conditionOf(service, 'Accepted')
	return accepted?.status === 'False' ? accepted.message : undefined
}

export function backupOf(database: Database): Backup {
	const backedUp = conditionOf(database, 'BackedUp')
	if (backedUp?.status === 'False') return { state: 'missing' }
	return backedUp?.status === 'True' && database.lastBackupAt
		? { state: 'done', at: database.lastBackupAt }
		: { state: 'unconfirmed' }
}

export function diskAlertOf({ resources, usage }: Service): number | undefined {
	const share = usage.storage / resources.storage
	return share >= diskAlertShare ? share : undefined
}

export function needsAttention(service: Service): boolean {
	const { state } = availabilityOf(service)
	return (
		state === 'failed' ||
		state === 'unknown' ||
		refusalOf(service) !== undefined ||
		diskAlertOf(service) !== undefined ||
		(service.kind === 'db' && backupOf(service).state === 'missing')
	)
}

export function countByKind(
	services: readonly Service[],
): Readonly<Record<ServiceKind, number>> {
	const count = (kind: ServiceKind) =>
		services.filter((service) => service.kind === kind).length
	return { db: count('db'), storage: count('storage'), app: count('app') }
}

function conditionOf(
	{ conditions }: Service,
	type: Condition['type'],
): Condition | undefined {
	return conditions.find((condition) => condition.type === type)
}
