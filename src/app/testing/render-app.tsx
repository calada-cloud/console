import { createMemoryHistory } from '@tanstack/react-router'
import { render } from '@testing-library/react'
import { createMemorySandbox } from '#/modules/sandbox/adapters/memory-sandbox'
import type { NetworkMode } from '#/modules/sandbox/domain/sandbox.port'
import {
	createMemorySession,
	sampleUsers,
} from '#/modules/session/adapters/memory-session'
import { App } from '../app'
import { createAppRouter } from '../router'

interface Options {
	readonly accountId?: (typeof sampleUsers)[number]['id']
	readonly network?: NetworkMode
	readonly production?: boolean
}

export function renderApp(path: string, options: Options = {}) {
	const { accountId, network, production = false } = options
	const sandbox = createMemorySandbox({
		accounts: sampleUsers,
		storage: sessionStorage,
		delays: { normal: 0, slow: 400, failing: 0 },
	})
	if (accountId) sandbox.signInAs(accountId)
	if (network) sandbox.setNetwork(network)

	const session = createMemorySession({ sandbox, storage: sessionStorage })
	const router = createAppRouter(
		production ? { session } : { session, sandbox },
		createMemoryHistory({ initialEntries: [path] }),
	)
	return { router, ...render(<App router={router} />) }
}
