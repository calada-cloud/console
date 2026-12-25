import type { ServiceKind } from '#/modules/services/domain/service-kind'
import { NotFound } from '#/shared/domain/errors'
import type { Resources } from '#/shared/domain/resources'

export const categories = [
	'data',
	'storage',
	'applications',
	'messaging',
	'ai',
	'security',
] as const

export type Category = (typeof categories)[number]

export const sizeIds = ['small', 'medium', 'large'] as const

export type SizeId = (typeof sizeIds)[number]

export interface ChoiceField {
	readonly type: 'choice'
	readonly id: string
	readonly label: string
	readonly initial: string
	readonly options: readonly {
		readonly value: string
		readonly label: string
	}[]
}

export interface TextField {
	readonly type: 'text'
	readonly id: string
	readonly label: string
	readonly example: string
}

export interface ToggleField {
	readonly type: 'toggle'
	readonly id: string
	readonly label: string
	readonly hint: string
	readonly initial: boolean
	/** Set when the platform acts every day at a fixed UTC hour. */
	readonly dailyAtUtcHour?: number
}

export type CatalogField = ChoiceField | TextField | ToggleField

interface CommonEntry {
	readonly category: Category
	readonly title: string
	readonly summary: string
	readonly keywords: string
}

export interface AvailableEntry extends CommonEntry {
	readonly availability: 'available'
	readonly id: ServiceKind
	readonly suggestedName: string
	readonly sizes: Readonly<Record<SizeId, Resources>>
	readonly fields: readonly CatalogField[]
}

export interface UnavailableEntry extends CommonEntry {
	readonly availability: 'soon' | 'on-request'
	readonly id:
		| 'cache'
		| 'search'
		| 'cron'
		| 'registry'
		| 'queue'
		| 'stream'
		| 'model'
		| 'agent'
		| 'secrets'
}

export type CatalogEntry = AvailableEntry | UnavailableEntry

export type Settings = Readonly<Record<string, string | boolean>>

export function parseCategory(value: unknown): Category | undefined {
	return categories.find((category) => category === value)
}

export function isAvailable(entry: CatalogEntry): entry is AvailableEntry {
	return entry.availability === 'available'
}

export function findAvailable(
	entries: readonly CatalogEntry[],
	id: string,
): AvailableEntry {
	const entry = entries.filter(isAvailable).find((entry) => entry.id === id)
	if (!entry) throw new NotFound()
	return entry
}

export function initialSettings(fields: readonly CatalogField[]): Settings {
	return Object.fromEntries(
		fields.map((field) => [
			field.id,
			field.type === 'text' ? '' : field.initial,
		]),
	)
}
