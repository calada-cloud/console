import type { Platform } from './platform'

export interface PlatformPort {
	get(signal?: AbortSignal): Promise<Platform>
}
