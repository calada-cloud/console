import { describe, expect, it } from 'vitest'
import type { CatalogEntry, Category } from './catalog'
import { searchCatalog, searchWords } from './catalog-search'

const categoryNames: Record<Category, string> = {
	data: 'Données',
	storage: 'Stockage',
	applications: 'Applications',
	messaging: 'Messagerie',
	ai: 'IA',
	security: 'Sécurité',
}

const entries: readonly CatalogEntry[] = [
	{
		id: 'queue',
		availability: 'soon',
		category: 'messaging',
		title: 'File de messages',
		summary: 'Fait communiquer tes applications',
		keywords: 'nats message envoyer',
	},
	{
		id: 'stream',
		availability: 'soon',
		category: 'messaging',
		title: "Flux d'événements",
		summary: 'De gros volumes, relus à volonté',
		keywords: 'kafka streaming evenement',
	},
	{
		id: 'cron',
		availability: 'soon',
		category: 'applications',
		title: 'Tâche planifiée',
		summary: 'Un programme lancé à heure fixe',
		keywords: 'cron job',
	},
]

const search = (query: string) =>
	searchCatalog(entries, query, categoryNames).map(({ id }) => id)

describe('searchCatalog', () => {
	it.each([
		['envoyer des messages', ['queue']],
		['envoyer un message', ['queue']],
		['TACHES planifiees', ['cron']],
		["des flux d'événements", ['stream']],
		['jobs', ['cron']],
		['messagerie', ['queue', 'stream']],
		['nats kafka', []],
		['', ['queue', 'stream', 'cron']],
		['de la', ['queue', 'stream', 'cron']],
	])('finds "%s"', (query, ids) => {
		expect(search(query)).toEqual(ids)
	})
})

describe('searchWords', () => {
	it('drops accents, plurals, empty words and punctuation', () => {
		expect(searchWords("  L'envoi de mes données, s3 & jeux ! ")).toEqual([
			'envoi',
			'donnee',
			's3',
			'jeu',
		])
	})
})
