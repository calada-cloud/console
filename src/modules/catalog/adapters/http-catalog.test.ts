import { describe, expect, it } from 'vitest'
import {
	createHttpClient,
	InvalidResponse,
} from '#/shared/adapters/http-client'
import { describeCatalogPort } from './catalog-port.contract'
import { createHttpCatalog } from './http-catalog'
import { catalogExample, databaseExample } from './testing/catalog-example'

function catalogAnswering(body: unknown) {
	const fetch: typeof globalThis.fetch = async (input, init) => {
		init?.signal?.throwIfAborted()
		return init?.method === 'GET' &&
			String(input) === 'http://api.test/api/v1/catalog'
			? Response.json(body)
			: Response.json(
					{ code: 'not_found', message: 'Not found' },
					{ status: 404 },
				)
	}
	const http = createHttpClient({
		baseUrl: 'http://api.test',
		authentication: {
			token: async () => 't',
			renew: () => Promise.reject(new Error('renew')),
		},
		fetch,
	})
	return createHttpCatalog({ http })
}

const listOf = (...items: unknown[]) => catalogAnswering({ items }).list()

const cache = {
	availability: 'soon',
	id: 'cache',
	category: 'data',
	title: 'Cache',
	summary: 'Données rapides et temporaires',
	keywords: ['redis', 'valkey'],
}

describeCatalogPort('http', () => catalogAnswering(catalogExample))

describe('http catalog', () => {
	it('translates the example of the contract', async () => {
		expect(await catalogAnswering(catalogExample).list()).toEqual([
			{
				availability: 'available',
				id: 'db',
				category: 'data',
				title: 'Base de données',
				summary: 'PostgreSQL 17 ou 18',
				keywords: 'sql postgres table',
				suggestedName: 'commandes-db',
				sizes: {
					small: { cpu: 1000, memory: 2048, storage: 20480 },
					medium: { cpu: 2000, memory: 4096, storage: 51200 },
					large: { cpu: 4000, memory: 16384, storage: 204800 },
				},
				fields: [
					{
						type: 'choice',
						id: '/version',
						label: 'Version',
						initial: '18',
						options: [
							{ value: '18', label: 'PostgreSQL 18' },
							{ value: '17', label: 'PostgreSQL 17' },
						],
					},
					{
						type: 'toggle',
						id: '/backupSettings/enabled',
						label: 'Sauvegarde chaque nuit',
						hint: 'gardée 14 jours',
						initial: true,
						dailyAtUtcHour: 3,
					},
				],
			},
		])
	})

	it('keeps a text field, and a toggle without daily hour', async () => {
		const text = {
			type: 'text',
			path: '/image',
			label: 'Image',
			example: 'boutique/back-office:latest',
		}
		const toggle = {
			type: 'toggle',
			path: '/keepVersions',
			label: 'Versions',
			hint: '30 jours',
			initial: false,
			dailyAtUtcHour: null,
		}

		const [entry] = await listOf({
			...databaseExample,
			fields: [text, toggle],
		})

		expect(entry).toHaveProperty('fields', [
			{
				type: 'text',
				id: '/image',
				label: 'Image',
				example: 'boutique/back-office:latest',
			},
			{
				type: 'toggle',
				id: '/keepVersions',
				label: 'Versions',
				hint: '30 jours',
				initial: false,
			},
		])
		expect(entry).not.toHaveProperty('fields.1.dailyAtUtcHour')
	})

	it('translates what is not available yet', async () => {
		const entries = await listOf(cache, {
			...cache,
			availability: 'on_request',
			id: 'model',
			category: 'ai',
		})

		expect(entries).toEqual([
			{ ...cache, keywords: 'redis valkey' },
			{
				...cache,
				availability: 'on-request',
				id: 'model',
				category: 'ai',
				keywords: 'redis valkey',
			},
		])
	})

	it('leaves out unknown kinds and categories, and keeps the rest', async () => {
		const entries = await listOf(
			{ ...databaseExample, id: 'blockchain' },
			{ ...cache, id: 'blockchain' },
			{ ...cache, id: 'search', category: 'games' },
			{ ...databaseExample, category: 'games' },
			cache,
		)

		expect(entries.map(({ id }) => id)).toEqual(['cache'])
	})

	it('leaves out unknown field types, and keeps the rest', async () => {
		const [entry] = await listOf({
			...databaseExample,
			fields: [
				{ type: 'slider', path: '/replicas', label: 'Copies' },
				...databaseExample.fields,
			],
		})

		expect(entry).toHaveProperty('fields.length', 2)
		expect(entry).toHaveProperty('fields.0.id', '/version')
	})

	const { suggestedName: _, ...unnamed } = databaseExample
	const [choice, toggle] = databaseExample.fields

	it.each([
		['a suggested name', unnamed],
		[
			'the label of a known field',
			{ ...databaseExample, fields: [{ ...choice, label: undefined }] },
		],
		[
			'the daily hour of a toggle',
			{
				...databaseExample,
				fields: [{ ...toggle, dailyAtUtcHour: undefined }],
			},
		],
		[
			'a readable quantity',
			{
				...databaseExample,
				sizes: {
					...databaseExample.sizes,
					small: { cpu: '1', memory: '2GB', storage: '20Gi' },
				},
			},
		],
	])('refuses an answer without %s', async (_name, entry) => {
		await expect(listOf(entry)).rejects.toThrow(InvalidResponse)
	})
})
