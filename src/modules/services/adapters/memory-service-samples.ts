import { serviceName } from '#/shared/domain/identifiers'
import {
	parseBytes,
	parseCpu,
	parseResources,
	type Resources,
} from '#/shared/domain/resources'
import type { Beneficiary, Grant } from '../domain/access'
import type { Condition, Service } from '../domain/service'

export interface StoredService {
	readonly service: Service
	readonly createdBy: string
	readonly compute?: Compute
	readonly version?: string
	readonly access: readonly Grant[]
	readonly backups: readonly Date[]
	readonly onlineAt?: number
	readonly accessConfirmedAt?: number
}

export const ready: Condition = {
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

function watchedServices(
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
	}
}

/** Services that run without anything to say, to fill the other projects. */
function calmServices(
	now: Date,
): Readonly<Record<string, readonly StoredService[]>> {
	const lastBackupAt = lastNightlyBackup(now)
	const backups = lastNights(now)
	const calm = (service: Service, createdBy: string): StoredService => ({
		service,
		createdBy,
		compute: {
			memory: Math.round(service.resources.memory * 0.6),
			cpu: Math.round(service.resources.cpu * 0.4),
		},
		access: [],
		backups: service.kind === 'db' ? backups : [],
		...(service.kind === 'db' && { version: '18' }),
	})
	const database = (
		name: string,
		memory: string,
		cpu: string,
		storage: string,
		used: string,
	): Service => ({
		kind: 'db',
		name: serviceName(name),
		resources: parseResources({ memory, cpu, storage }),
		usage: { storage: parseBytes(used) },
		conditions: [...online, backedUp],
		lastBackupAt,
	})
	const files = (
		name: string,
		storage: string,
		used: string,
		fileCount: number,
	): Service => ({
		kind: 'storage',
		name: serviceName(name),
		resources: parseResources({ memory: '0', cpu: '0', storage }),
		usage: { storage: parseBytes(used) },
		conditions: online,
		fileCount,
	})
	const app = (name: string, memory: string, cpu: string): Service => ({
		kind: 'app',
		name: serviceName(name),
		resources: parseResources({ memory, cpu, storage: '0' }),
		usage: { storage: 0 },
		conditions: online,
	})

	return {
		entrepot: [
			database('entrepot-db', '16Gi', '6', '1500Gi', '930Gi'),
			database('analyses-db', '16Gi', '6', '900Gi', '410Gi'),
			database('suivi-db', '4Gi', '2', '100Gi', '22Gi'),
			files('exports', '250Gi', '138Gi', 8_420),
			app('import-nuit', '4Gi', '2'),
			app('api-donnees', '4Gi', '2'),
			app('tableau-de-bord', '2Gi', '1'),
			app('controle-qualite', '2Gi', '1'),
			app('alertes-stock', '1Gi', '500m'),
			app('envoi-rapports', '1Gi', '500m'),
		].map((service) => calm(service, 'Nadia Cherif')),
		prototype: [],
		corpus: [
			database('corpus-db', '16Gi', '4', '400Gi', '215Gi'),
			database('annotations-db', '8Gi', '2', '100Gi', '37Gi'),
			files('corpus', '600Gi', '391Gi', 1_204_300),
			files('modeles', '300Gi', '164Gi', 212),
			app('indexation', '8Gi', '4'),
			app('recherche-web', '4Gi', '2'),
			app('annotation-web', '2Gi', '1'),
			app('nettoyage', '2Gi', '1'),
		].map((service) => calm(service, 'Julie Caron')),
		intranet: [
			database('paie-db', '4Gi', '2', '100Gi', '31Gi'),
			database('rh-db', '2Gi', '1', '20Gi', '6Gi'),
			files('documents', '200Gi', '84Gi', 15_730),
			files('archives-paie', '100Gi', '47Gi', 9_360),
			app('intranet-web', '2Gi', '1'),
			app('annuaire', '2Gi', '1'),
			app('conges', '2Gi', '1'),
		].map((service) => calm(service, 'Hugo Blanc')),
	}
}

export function sampleServices(
	now: Date,
): Readonly<Record<string, readonly StoredService[]>> {
	const records = sampleRecords(now)
	return {
		...Object.fromEntries(
			Object.entries(watchedServices(now)).map(([project, services]) => [
				project,
				services.map((service) => ({
					createdBy: '',
					access: [],
					backups: [],
					...records[service.name],
					service,
				})),
			]),
		),
		...calmServices(now),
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
	const nights = lastNights(now)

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

function lastNights(now: Date): readonly Date[] {
	const lastBackup = lastNightlyBackup(now)
	return Array.from({ length: 14 }, (_, index) => {
		const night = new Date(lastBackup)
		night.setUTCDate(night.getUTCDate() - 13 + index)
		return night
	})
}

function lastNightlyBackup(now: Date): Date {
	const backup = new Date(now)
	backup.setUTCHours(3, 0, 0, 0)
	if (backup > now) backup.setUTCDate(backup.getUTCDate() - 1)
	return backup
}
