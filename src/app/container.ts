import { createMemorySandbox } from '#/modules/sandbox/adapters/memory-sandbox'
import {
	createMemorySession,
	sampleUsers,
} from '#/modules/session/adapters/memory-session'
import type { Ports } from './ports'

export function createPorts(): Ports {
	const sandbox = createMemorySandbox({
		accounts: sampleUsers,
		storage: window.sessionStorage,
	})
	const session = createMemorySession({
		sandbox,
		storage: window.sessionStorage,
	})
	return import.meta.env.PROD ? { session } : { session, sandbox }
}
