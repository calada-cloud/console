import { NotFound } from '#/shared/domain/errors'
import {
	type ProjectId,
	type ServiceName,
	serviceName,
} from '#/shared/domain/identifiers'
import {
	parseBytes,
	parseCpu,
	parseResources,
	type Resources,
} from '#/shared/domain/resources'
import type { Beneficiary, Grant } from '../domain/access'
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

interface SampleRecord {
	readonly createdBy: string
	readonly compute?: Compute
	readonly version?: string
	readonly access?: readonly Grant[]
	readonly backups?: readonly Date[]
}

type Compute = Pick<Resources, 'memory' | 'cpu'>

const compute = (memory: string, cpu: string): Compute => ({
	memory: parseBytes(memory),
	cpu: parseCpu(cpu),
})

const application = (name: string): Beneficiary => ({
	kind: 'application',
	id: name,
	name,
})

function sampleRecords(now: Date): Readonly<Record<string, SampleRecord>> {
	const minutesAgo = (minutes: number) =>
		new Date(now.getTime() - minutes * 60_000)
	const yesterday = new Date(
		now.getFullYear(),
		now.getMonth(),
		now.getDate() - 1,
		16,
		20,
	)
	const lastBackup = lastNightlyBackup(now)
	const nights = Array.from({ length: 14 }, (_, index) => {
		const night = new Date(lastBackup)
		night.setUTCDate(night.getUTCDate() - 13 + index)
		return night
	})

	return {
		'boutique-db': {
			createdBy: 'Léa Martin',
			version: '18',
			compute: compute('5222Mi', '900m'),
			backups: nights,
			access: [
				{
					beneficiary: application('boutique-api'),
					role: 'write',
					lastUsedAt: now,
				},
				{
					beneficiary: application('envoi-mails'),
					role: 'read',
					lastUsedAt: minutesAgo(4),
				},
				{
					beneficiary: {
						kind: 'member',
						id: 'lea.martin',
						name: 'Léa Martin',
					},
					role: 'write',
					lastUsedAt: yesterday,
				},
			],
		},
		'catalogue-db': {
			createdBy: 'Tom Nguyen',
			version: '17',
			compute: compute('2150Mi', '400m'),
			backups: nights,
			access: [
				{
					beneficiary: application('boutique-api'),
					role: 'read',
					lastUsedAt: minutesAgo(1),
				},
			],
		},
		'photos-produits': {
			createdBy: 'Karim Haddad',
			compute: compute('0', '0'),
			access: [
				{
					beneficiary: application('boutique-web'),
					role: 'read',
					lastUsedAt: minutesAgo(2),
				},
			],
		},
		'boutique-web': {
			createdBy: 'Léa Martin',
			compute: compute('1126Mi', '300m'),
		},
		'boutique-api': {
			createdBy: 'Léa Martin',
			compute: compute('2458Mi', '1200m'),
		},
		'envoi-mails': {
			createdBy: 'Inès Robert',
			compute: compute('410Mi', '100m'),
		},
		'ventes-db': {
			createdBy: 'Marc Lefort',
			version: '17',
			compute: compute('12Gi', '2600m'),
			backups: nights.slice(0, -1),
			access: [
				{
					beneficiary: application('export-ventes'),
					role: 'read',
					lastUsedAt: yesterday,
				},
			],
		},
		'previsions-db': { createdBy: 'Marc Lefort', version: '18' },
		rapports: { createdBy: 'Marc Lefort', compute: compute('0', '0') },
		'export-ventes': { createdBy: 'Marc Lefort' },
	}
}

function lastNightlyBackup(now: Date): Date {
	const backup = new Date(now)
	backup.setUTCHours(3, 0, 0, 0)
	if (backup > now) backup.setUTCDate(backup.getUTCDate() - 1)
	return backup
}

export interface StoredService {
	readonly service: Service
	readonly createdBy: string
	readonly compute?: Compute
	readonly version?: string
	readonly access: readonly Grant[]
	readonly backups: readonly Date[]
	readonly onlineAt?: number
}

export interface MemoryServiceStore {
	list(project: ProjectId): readonly Service[]
	get(project: ProjectId, name: ServiceName): StoredService
	/** Adds a service that starts, then goes online after a while. */
	start(
		project: ProjectId,
		stored: Pick<StoredService, 'service' | 'createdBy' | 'version'>,
	): void
	replace(project: ProjectId, name: ServiceName, stored: StoredService): void
	remove(project: ProjectId, name: ServiceName): void
}

const startupTime = 15_000

export function createMemoryServiceStore(): MemoryServiceStore {
	const now = new Date()
	const records = sampleRecords(now)
	const servicesByProject: Record<string, readonly StoredService[]> =
		Object.fromEntries(
			Object.entries(sampleServices(now)).map(([project, services]) => [
				project,
				services.map((service) => ({
					createdBy: '',
					access: [],
					backups: [],
					...records[service.name],
					service,
				})),
			]),
		)

	const all = (project: ProjectId) => {
		const services = servicesByProject[project]
		if (!services) throw new NotFound()
		return services.map(settled)
	}
	const get = (project: ProjectId, name: ServiceName) => {
		const stored = all(project).find(({ service }) => service.name === name)
		if (!stored) throw new NotFound()
		return stored
	}

	return {
		list: (project) => all(project).map(({ service }) => service),
		get,
		start: (project, stored) => {
			servicesByProject[project] = [
				...all(project),
				{
					...stored,
					access: [],
					backups: [],
					onlineAt: Date.now() + startupTime,
				},
			]
		},
		replace: (project, name, replacement) => {
			const replaced = get(project, name)
			servicesByProject[project] = all(project).map((stored) =>
				stored.service.name === replaced.service.name ? replacement : stored,
			)
		},
		remove: (project, name) => {
			const removed = get(project, name)
			servicesByProject[project] = all(project).filter(
				({ service }) => service.name !== removed.service.name,
			)
		},
	}
}

function settled(stored: StoredService): StoredService {
	const { onlineAt, ...started } = stored
	if (onlineAt === undefined || onlineAt > Date.now()) return stored
	const { service } = stored
	return {
		...started,
		compute: {
			memory: Math.round(service.resources.memory * 0.1),
			cpu: Math.round(service.resources.cpu * 0.05),
		},
		service: {
			...service,
			conditions: service.conditions.map((condition) =>
				condition.type === 'Ready' ? ready : condition,
			),
		},
	}
}
