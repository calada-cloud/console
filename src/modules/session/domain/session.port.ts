import type { Session } from './session'

export interface SessionPort {
	current(signal?: AbortSignal): Promise<Session>
}
