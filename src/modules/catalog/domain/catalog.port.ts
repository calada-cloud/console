import type { CatalogEntry } from './catalog'

export interface CatalogPort {
	list(signal?: AbortSignal): Promise<readonly CatalogEntry[]>
}
