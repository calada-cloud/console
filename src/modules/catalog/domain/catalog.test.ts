import { describe, expect, it } from 'vitest'
import { NotFound } from '#/shared/domain/errors'
import { parseResources } from '#/shared/domain/resources'
import {
	type AvailableEntry,
	type CatalogEntry,
	findAvailable,
	initialSettings,
	parseCategory,
} from './catalog'

const size = parseResources({ cpu: '1', memory: '2Gi', storage: '20Gi' })

const database: AvailableEntry = {
	id: 'db',
	availability: 'available',
	category: 'data',
	title: 'Base de données',
	summary: '',
	keywords: '',
	suggestedName: 'commandes-db',
	sizes: { small: size, medium: size, large: size },
	fields: [
		{
			type: 'choice',
			id: 'version',
			label: 'Version',
			initial: '18',
			options: [{ value: '18', label: 'PostgreSQL 18' }],
		},
		{ type: 'text', id: 'image', label: 'Image', example: 'web:latest' },
		{
			type: 'toggle',
			id: 'backup',
			label: 'Sauvegarde',
			hint: '',
			initial: true,
		},
	],
}

const cache: CatalogEntry = {
	id: 'cache',
	availability: 'soon',
	category: 'data',
	title: 'Cache',
	summary: '',
	keywords: '',
}

describe('catalog', () => {
	it('opens only an available service', () => {
		expect(findAvailable([cache, database], 'db')).toBe(database)
		expect(() => findAvailable([cache, database], 'cache')).toThrow(NotFound)
		expect(() => findAvailable([cache, database], 'mysql')).toThrow(NotFound)
	})

	it('starts from the initial value of each field, never from an example', () => {
		expect(initialSettings(database.fields)).toEqual({
			version: '18',
			image: '',
			backup: true,
		})
	})

	it('ignores an unknown category', () => {
		expect(parseCategory('messaging')).toBe('messaging')
		expect(parseCategory('other')).toBeUndefined()
		expect(parseCategory(undefined)).toBeUndefined()
	})
})
