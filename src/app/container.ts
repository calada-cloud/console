import { createMemoryAudit } from '#/modules/audit/adapters/memory-audit'
import { createMemoryQuotas } from '#/modules/quotas/adapters/memory-quotas'
import {
	createMemorySandbox,
	type MemorySandbox,
} from '#/modules/sandbox/adapters/memory-sandbox'
import { createMemoryServices } from '#/modules/services/adapters/memory-services'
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
	const ports = createMemoryPorts(sandbox)
	return import.meta.env.PROD ? ports : { ...ports, sandbox }
}

export function createMemoryPorts(sandbox: MemorySandbox): Ports {
	return {
		session: createMemorySession({ sandbox, storage: window.sessionStorage }),
		services: createMemoryServices({ sandbox }),
		quotas: createMemoryQuotas({ sandbox }),
		audit: createMemoryAudit({ sandbox }),
	}
}
