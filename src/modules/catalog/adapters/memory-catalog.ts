import type { MemorySandbox } from '#/modules/sandbox/adapters/memory-sandbox'
import { parseResources } from '#/shared/domain/resources'
import type { CatalogEntry } from '../domain/catalog'
import type { CatalogPort } from '../domain/catalog.port'

const sampleCatalog: readonly CatalogEntry[] = [
	{
		id: 'db',
		availability: 'available',
		category: 'data',
		title: 'Base de données',
		summary: 'PostgreSQL, sauvegardée chaque nuit',
		keywords: 'sql postgres table',
		suggestedName: 'commandes-db',
		sizes: {
			small: parseResources({ cpu: '1', memory: '2Gi', storage: '20Gi' }),
			medium: parseResources({ cpu: '2', memory: '4Gi', storage: '50Gi' }),
			large: parseResources({ cpu: '4', memory: '16Gi', storage: '200Gi' }),
		},
		fields: [
			{
				type: 'choice',
				id: 'version',
				label: 'Version',
				initial: '18',
				options: [
					{ value: '18', label: 'PostgreSQL 18' },
					{ value: '17', label: 'PostgreSQL 17' },
				],
			},
			{
				type: 'toggle',
				id: 'backup',
				label: 'Sauvegarde chaque nuit',
				hint: 'gardée 14 jours',
				initial: true,
				dailyAtUtcHour: 3,
			},
		],
	},
	{
		id: 'app',
		availability: 'available',
		category: 'applications',
		title: 'Application',
		summary: 'Ton code en ligne, avec son adresse',
		keywords: 'site web api conteneur docker image deployer',
		suggestedName: 'back-office',
		sizes: {
			small: parseResources({ cpu: '1', memory: '1Gi', storage: '5Gi' }),
			medium: parseResources({ cpu: '1', memory: '2Gi', storage: '10Gi' }),
			large: parseResources({ cpu: '2', memory: '4Gi', storage: '20Gi' }),
		},
		fields: [
			{
				type: 'text',
				id: 'image',
				label: 'Image',
				example: 'boutique/back-office:latest',
			},
			{
				type: 'choice',
				id: 'access',
				label: 'Accès',
				initial: 'public',
				options: [
					{ value: 'public', label: 'Public' },
					{ value: 'project', label: 'Privé au projet' },
				],
			},
		],
	},
	{
		id: 'storage',
		availability: 'available',
		category: 'storage',
		title: 'Stockage de fichiers',
		summary: 'Images, documents, exports',
		keywords: 's3 bucket minio garage objet fichier',
		suggestedName: 'factures',
		sizes: {
			small: parseResources({ cpu: '0', memory: '0', storage: '50Gi' }),
			medium: parseResources({ cpu: '0', memory: '0', storage: '200Gi' }),
			large: parseResources({ cpu: '0', memory: '0', storage: '500Gi' }),
		},
		fields: [
			{
				type: 'choice',
				id: 'visibility',
				label: 'Visibilité',
				initial: 'private',
				options: [
					{ value: 'private', label: 'Privé' },
					{ value: 'public-read', label: 'Public en lecture' },
				],
			},
			{
				type: 'toggle',
				id: 'keepVersions',
				label: 'Garder les anciennes versions',
				hint: 'Pendant 30 jours',
				initial: true,
			},
		],
	},
	{
		id: 'cache',
		availability: 'soon',
		category: 'data',
		title: 'Cache',
		summary: 'Données rapides et temporaires',
		keywords: 'redis valkey memoire session rapide',
	},
	{
		id: 'search',
		availability: 'soon',
		category: 'data',
		title: 'Moteur de recherche',
		summary: 'Recherche dans tes textes',
		keywords: 'elasticsearch opensearch texte index',
	},
	{
		id: 'cron',
		availability: 'soon',
		category: 'applications',
		title: 'Tâche planifiée',
		summary: 'Un programme lancé à heure fixe',
		keywords: 'cron job batch planifier heure',
	},
	{
		id: 'registry',
		availability: 'soon',
		category: 'storage',
		title: "Registre d'images",
		summary: 'Les images de tes applications',
		keywords: 'docker harbor conteneur oci image',
	},
	{
		id: 'queue',
		availability: 'soon',
		category: 'messaging',
		title: 'File de messages',
		summary: 'Fait communiquer tes applications',
		keywords: 'nats rabbitmq message envoyer asynchrone',
	},
	{
		id: 'stream',
		availability: 'soon',
		category: 'messaging',
		title: "Flux d'événements",
		summary: 'De gros volumes, relus à volonté',
		keywords: 'kafka iggy streaming evenement',
	},
	{
		id: 'model',
		availability: 'on-request',
		category: 'ai',
		title: 'Modèle IA',
		summary: 'Un modèle privé sur tes GPU',
		keywords: 'gpu llm vllm mistral qwen inference',
	},
	{
		id: 'agent',
		availability: 'on-request',
		category: 'ai',
		title: 'Agent IA',
		summary: 'Exécute des tâches, avec ses propres droits',
		keywords: 'matos agent automatiser llm',
	},
	{
		id: 'secrets',
		availability: 'soon',
		category: 'security',
		title: 'Secrets',
		summary: 'Clés et mots de passe, chiffrés',
		keywords: 'vault coffre mot de passe cle token',
	},
]

interface Options {
	readonly sandbox: Pick<MemorySandbox, 'respond'>
}

export function createMemoryCatalog({ sandbox }: Options): CatalogPort {
	return {
		list: (signal) =>
			sandbox.respond('catalog.list', () => sampleCatalog, signal),
	}
}
