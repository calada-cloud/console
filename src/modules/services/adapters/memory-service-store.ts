import { NotFound } from '#/shared/domain/errors'
import { type ProjectId, serviceName } from '#/shared/domain/identifiers'
import { parseBytes, parseResources } from '#/shared/domain/resources'
import type { Condition, Service } from '../domain/service'

const ready: Condition = {
	type: 'Ready',
	status: 'True',
	reason: 'Running',
	message: '',
}

const accepted: Condition = {
	type: 'Accepted',
	status: 'True',
	reason: 'WithinLimits',
	message: '',
}

const backedUp: Condition = {
	type: 'BackedUp',
	status: 'True',
	reason: 'BackupSucceeded',
	message: '',
}

const online = [ready, accepted]

function sampleServices(
	now: Date,
): Readonly<Record<string, readonly Service[]>> {
	const lastBackupAt = lastNightlyBackup(now)
	return {
		boutique: [
			{
				kind: 'db',
				name: serviceName('boutique-db'),
				resources: parseResources({ memory: '8Gi', cpu: '4', storage: '40Gi' }),
				usage: { storage: parseBytes('18Gi') },
				conditions: [...online, backedUp],
				lastBackupAt,
			},
			{
				kind: 'db',
				name: serviceName('catalogue-db'),
				resources: parseResources({ memory: '4Gi', cpu: '2', storage: '20Gi' }),
				usage: { storage: parseBytes('17613Mi') },
				conditions: [...online, backedUp],
				lastBackupAt,
			},
			{
				kind: 'storage',
				name: serviceName('photos-produits'),
				resources: parseResources({ memory: '0', cpu: '0', storage: '120Gi' }),
				usage: { storage: parseBytes('74Gi') },
				conditions: online,
				fileCount: 48_210,
			},
			{
				kind: 'app',
				name: serviceName('boutique-web'),
				resources: parseResources({ memory: '2Gi', cpu: '1', storage: '0' }),
				usage: { storage: 0 },
				conditions: online,
				publicHost: 'boutique.exemple.fr',
			},
			{
				kind: 'app',
				name: serviceName('boutique-api'),
				resources: parseResources({ memory: '4Gi', cpu: '2', storage: '0' }),
				usage: { storage: 0 },
				conditions: online,
			},
			{
				kind: 'app',
				name: serviceName('envoi-mails'),
				resources: parseResources({ memory: '2Gi', cpu: '1', storage: '0' }),
				usage: { storage: 0 },
				conditions: online,
			},
		],
		ventes: [
			{
				kind: 'db',
				name: serviceName('ventes-db'),
				resources: parseResources({
					memory: '16Gi',
					cpu: '4',
					storage: '200Gi',
				}),
				usage: { storage: parseBytes('96Gi') },
				conditions: [
					ready,
					{
						type: 'Accepted',
						status: 'False',
						reason: 'LimitExceeded',
						message: '16 Go de mémoire au maximum par base.',
					},
					{
						type: 'BackedUp',
						status: 'False',
						reason: 'BackupFailed',
						message: '',
					},
				],
			},
			{
				kind: 'db',
				name: serviceName('previsions-db'),
				resources: parseResources({ memory: '4Gi', cpu: '2', storage: '50Gi' }),
				usage: { storage: 0 },
				conditions: [
					{ type: 'Ready', status: 'False', reason: 'Starting', message: '' },
					accepted,
				],
			},
			{
				kind: 'storage',
				name: serviceName('rapports'),
				resources: parseResources({ memory: '0', cpu: '0', storage: '200Gi' }),
				usage: { storage: parseBytes('12Gi') },
				conditions: online,
				fileCount: 1_320,
			},
			{
				kind: 'app',
				name: serviceName('export-ventes'),
				resources: parseResources({ memory: '2Gi', cpu: '1', storage: '0' }),
				usage: { storage: 0 },
				conditions: [
					{
						type: 'Ready',
						status: 'False',
						reason: 'ImageNotFound',
						message: "L'image ventes/export:v12 est introuvable.",
					},
					accepted,
				],
			},
		],
		prototype: [],
	}
}

function lastNightlyBackup(now: Date): Date {
	const backup = new Date(now)
	backup.setUTCHours(3, 0, 0, 0)
	if (backup > now) backup.setUTCDate(backup.getUTCDate() - 1)
	return backup
}

export interface MemoryServiceStore {
	list(project: ProjectId): readonly Service[]
	/** Adds a service that starts, then goes online after a while. */
	start(project: ProjectId, service: Service): void
}

const defaultStartupTime = 15_000

export function createMemoryServiceStore({
	startupTime = defaultStartupTime,
}: {
	readonly startupTime?: number
} = {}): MemoryServiceStore {
	const servicesByProject = { ...sampleServices(new Date()) }
	const onlineAt = new WeakMap<Service, number>()

	const list = (project: ProjectId) => {
		const services = servicesByProject[project]
		if (!services) throw new NotFound()
		return services
	}

	return {
		list: (project) =>
			list(project).map((service) =>
				(onlineAt.get(service) ?? Number.POSITIVE_INFINITY) <= Date.now()
					? goOnline(service)
					: service,
			),
		start: (project, service) => {
			onlineAt.set(service, Date.now() + startupTime)
			servicesByProject[project] = [...list(project), service]
		},
	}
}

function goOnline(service: Service): Service {
	return {
		...service,
		conditions: service.conditions.map((condition) =>
			condition.type === 'Ready' ? ready : condition,
		),
	}
}
