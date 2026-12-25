import * as v from 'valibot'
import { parseServiceKind } from '#/modules/services/domain/service-kind'
import type { HttpClient } from '#/shared/adapters/http-client'
import { parseResources } from '#/shared/domain/resources'
import {
	type CatalogEntry,
	parseCategory,
	type UnavailableEntry,
} from '../domain/catalog'
import type { CatalogPort } from '../domain/catalog.port'

const unavailableIds: readonly UnavailableEntry['id'][] = [
	'cache',
	'search',
	'cron',
	'registry',
	'queue',
	'stream',
	'model',
	'agent',
	'secrets',
]

const pathSchema = v.pipe(v.string(), v.regex(/^(\/[A-Za-z]+)+$/))

const knownFieldSchema = v.variant('type', [
	v.object({
		type: v.literal('choice'),
		path: pathSchema,
		label: v.string(),
		initial: v.string(),
		options: v.pipe(
			v.array(v.object({ value: v.string(), label: v.string() })),
			v.minLength(1),
		),
	}),
	v.object({
		type: v.literal('text'),
		path: pathSchema,
		label: v.string(),
		example: v.string(),
	}),
	v.object({
		type: v.literal('toggle'),
		path: pathSchema,
		label: v.string(),
		hint: v.string(),
		initial: v.boolean(),
		dailyAtUtcHour: v.nullable(
			v.pipe(v.number(), v.integer(), v.minValue(0), v.maxValue(23)),
		),
	}),
])

const fieldSchema = v.union([
	knownFieldSchema,
	v.pipe(
		v.object({
			type: v.pipe(v.string(), v.notValues(['choice', 'text', 'toggle'])),
		}),
		v.transform(() => undefined),
	),
])

const bytesSchema = v.pipe(v.string(), v.regex(/^[1-9]\d*(Mi|Gi|Ti)$/))

const resourcesSchema = v.pipe(
	v.object({
		cpu: v.pipe(v.string(), v.regex(/^(\d+m|\d+(\.\d{1,3})?)$/)),
		memory: bytesSchema,
		storage: bytesSchema,
	}),
	v.transform(parseResources),
)

const textEntries = {
	id: v.string(),
	category: v.string(),
	title: v.string(),
	summary: v.string(),
	keywords: v.array(v.string()),
}

const entrySchema = v.variant('availability', [
	v.object({
		...textEntries,
		availability: v.literal('available'),
		suggestedName: v.string(),
		sizes: v.object({
			small: resourcesSchema,
			medium: resourcesSchema,
			large: resourcesSchema,
		}),
		fields: v.array(fieldSchema),
	}),
	v.object({
		...textEntries,
		availability: v.picklist(['soon', 'on_request']),
	}),
])

const catalogSchema = v.object({ items: v.array(entrySchema) })

function toField(field: v.InferOutput<typeof knownFieldSchema>) {
	const { path: id } = field
	switch (field.type) {
		case 'choice': {
			const { type, label, initial, options } = field
			return { type, id, label, initial, options }
		}
		case 'text': {
			const { type, label, example } = field
			return { type, id, label, example }
		}
		case 'toggle': {
			const { type, label, hint, initial, dailyAtUtcHour } = field
			return {
				type,
				id,
				label,
				hint,
				initial,
				...(dailyAtUtcHour !== null && { dailyAtUtcHour }),
			}
		}
	}
}

function toEntries(entry: v.InferOutput<typeof entrySchema>): CatalogEntry[] {
	const category = parseCategory(entry.category)
	if (!category) return []
	const { title, summary } = entry
	const common = {
		category,
		title,
		summary,
		keywords: entry.keywords.join(' '),
	}
	if (entry.availability === 'available') {
		const id = parseServiceKind(entry.id === 'database' ? 'db' : entry.id)
		if (!id) return []
		const { availability, suggestedName, sizes } = entry
		const fields = entry.fields.flatMap((field) =>
			field ? [toField(field)] : [],
		)
		return [{ ...common, availability, id, suggestedName, sizes, fields }]
	}
	const id = unavailableIds.find((known) => known === entry.id)
	if (!id) return []
	const availability =
		entry.availability === 'on_request' ? 'on-request' : entry.availability
	return [{ ...common, availability, id }]
}

export function createHttpCatalog({ http }: { http: HttpClient }): CatalogPort {
	return {
		async list(signal) {
			const { items } = await http.request({
				path: '/catalog',
				schema: catalogSchema,
				...(signal && { signal }),
			})
			return items.flatMap(toEntries)
		},
	}
}
