import { createMemoryAudit } from '#/modules/audit/adapters/memory-audit'
import { createMemoryCatalog } from '#/modules/catalog/adapters/memory-catalog'
import { createMemoryOrganizations } from '#/modules/organizations/adapters/memory-organizations'
import {
	createMemoryPlatform,
	sampleMachines,
} from '#/modules/platform/adapters/memory-platform'
import { capacityOf } from '#/modules/platform/domain/platform'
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
import { createMemoryDirectory } from '#/modules/teams/adapters/memory-directory'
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
	const directory = createMemoryDirectory()
	const store = createMemoryServiceStore()
	const audit = createMemoryAudit({ sandbox, directory })
	const quotas = createMemoryQuotas({
		sandbox,
		store,
		directory,
		audit,
		capacity: capacityOf(sampleMachines),
	})
	return {
		session: createMemorySession({
			sandbox,
			storage: window.sessionStorage,
			directory,
		}),
		catalog: createMemoryCatalog({ sandbox }),
		services: createMemoryServices({ sandbox, store, quotas, audit }),
		quotas,
		organizations: createMemoryOrganizations({
			sandbox,
			directory,
			store,
			audit,
		}),
		teams: createMemoryTeams({ sandbox, directory, quotas, store, audit }),
		platform: createMemoryPlatform({ sandbox, store }),
		audit,
	}
}
