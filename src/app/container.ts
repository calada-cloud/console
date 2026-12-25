import { createMemoryAudit } from '#/modules/audit/adapters/memory-audit'
import { createMemoryCatalog } from '#/modules/catalog/adapters/memory-catalog'
import { createMemoryQuotas } from '#/modules/quotas/adapters/memory-quotas'
import {
	createMemorySandbox,
	type MemorySandbox,
} from '#/modules/sandbox/adapters/memory-sandbox'
import { createMemoryServiceStore } from '#/modules/services/adapters/memory-service-store'
import { createMemoryServices } from '#/modules/services/adapters/memory-services'
import {
	createMemorySession,
	sampleUsers,
} from '#/modules/session/adapters/memory-session'
import { createMemoryTeams } from '#/modules/teams/adapters/memory-teams'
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
	const store = createMemoryServiceStore()
	const quotas = createMemoryQuotas({ sandbox, store })
	const audit = createMemoryAudit({ sandbox })
	return {
		session: createMemorySession({ sandbox, storage: window.sessionStorage }),
		catalog: createMemoryCatalog({ sandbox }),
		services: createMemoryServices({ sandbox, store, quotas, audit }),
		quotas,
		teams: createMemoryTeams({ sandbox }),
		audit,
	}
}
