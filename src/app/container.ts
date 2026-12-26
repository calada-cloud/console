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

export async function createPorts(): Promise<Ports> {
	const sandbox = createMemorySandbox({
		accounts: sampleUsers,
		storage: window.sessionStorage,
	})
	const ports = createMemoryPorts(sandbox)
	const apiUrl = import.meta.env.VITE_API_URL
	if (apiUrl) return { ...ports, ...(await createApiPorts(apiUrl)) }
	return import.meta.env.PROD ? ports : { ...ports, sandbox }
}

async function createApiPorts(
	apiUrl: string,
): Promise<
	Pick<
		Ports,
		| 'session'
		| 'catalog'
		| 'services'
		| 'quotas'
		| 'organizations'
		| 'teams'
		| 'platform'
		| 'audit'
	>
> {
	const issuer = import.meta.env.VITE_AUTH_ISSUER
	if (!issuer)
		throw new Error('VITE_AUTH_ISSUER is required when VITE_API_URL is set')
	const send: typeof fetch = (input, init) => window.fetch(input, init)
	const oidc = createOidc({
		issuer,
		clientId: import.meta.env.VITE_AUTH_CLIENT_ID || 'calada-console',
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
