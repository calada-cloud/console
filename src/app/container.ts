import { createHttpAudit } from '#/modules/audit/adapters/http-audit'
import { createMemoryAudit } from '#/modules/audit/adapters/memory-audit'
import { createHttpCatalog } from '#/modules/catalog/adapters/http-catalog'
import { createMemoryCatalog } from '#/modules/catalog/adapters/memory-catalog'
import { createHttpOrganizations } from '#/modules/organizations/adapters/http-organizations'
import { createMemoryOrganizations } from '#/modules/organizations/adapters/memory-organizations'
import { createHttpPlatform } from '#/modules/platform/adapters/http-platform'
import {
	createMemoryPlatform,
	sampleMachines,
} from '#/modules/platform/adapters/memory-platform'
import { capacityOf } from '#/modules/platform/domain/platform'
import { createHttpQuotas } from '#/modules/quotas/adapters/http-quotas'
import { createMemoryQuotas } from '#/modules/quotas/adapters/memory-quotas'
import {
	createMemorySandbox,
	type MemorySandbox,
} from '#/modules/sandbox/adapters/memory-sandbox'
import { createHttpServices } from '#/modules/services/adapters/http-services'
import { createMemoryServiceStore } from '#/modules/services/adapters/memory-service-store'
import { createMemoryServices } from '#/modules/services/adapters/memory-services'
import { createHttpSession } from '#/modules/session/adapters/http-session'
import {
	createMemorySession,
	sampleUsers,
} from '#/modules/session/adapters/memory-session'
import { createHttpTeams } from '#/modules/teams/adapters/http-teams'
import { createMemoryDirectory } from '#/modules/teams/adapters/memory-directory'
import { createMemoryTeams } from '#/modules/teams/adapters/memory-teams'
import { createHttpClient } from '#/shared/adapters/http-client'
import { createOidc } from '#/shared/adapters/oidc'
import type { Ports } from './ports'
import { developmentSettings, loadSettings, type Settings } from './settings'

export async function createPorts(): Promise<Ports> {
	const send: typeof fetch = (input, init) => window.fetch(input, init)
	if (import.meta.env.PROD)
		return createApiPorts(await loadSettings(send), send)
	const settings = developmentSettings(import.meta.env)
	if (settings) return createApiPorts(settings, send)
	const sandbox = createMemorySandbox({
		accounts: sampleUsers,
		storage: window.sessionStorage,
	})
	return { ...createMemoryPorts(sandbox), sandbox }
}

async function createApiPorts(
	{ apiUrl, issuer, clientId }: Settings,
	send: typeof fetch,
): Promise<Ports> {
	const oidc = createOidc({
		issuer,
		clientId,
		redirectUri: `${window.location.origin}/callback`,
		storage: window.sessionStorage,
		browser: {
			href: () => window.location.href,
			assign: (url) => window.location.assign(url),
			replace: (path) => window.history.replaceState(null, '', path),
		},
		fetch: send,
		now: Date.now,
	})
	await oidc.start()
	const http = createHttpClient({
		baseUrl: apiUrl,
		authentication: oidc,
		fetch: send,
	})
	return {
		session: createHttpSession({ http, storage: window.sessionStorage }),
		catalog: createHttpCatalog({ http }),
		services: createHttpServices({ http }),
		quotas: createHttpQuotas({ http }),
		organizations: createHttpOrganizations({ http }),
		teams: createHttpTeams({ http }),
		platform: createHttpPlatform({ http }),
		audit: createHttpAudit({ http }),
	}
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
