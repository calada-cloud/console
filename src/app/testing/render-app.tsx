import { createMemoryHistory } from '@tanstack/react-router'
import { render } from '@testing-library/react'
import type { NetworkMode } from '#/modules/sandbox/domain/sandbox.port'
import type { sampleUsers } from '#/modules/session/adapters/memory-session'
import { App } from '../app'
import { createMemoryPorts } from '../container'
import type { Ports } from '../ports'
import { createAppRouter } from '../router'
import { createInstantSandbox } from './instant-sandbox'

interface Options {
	readonly accountId?: (typeof sampleUsers)[number]['id']
	readonly network?: NetworkMode
	readonly production?: boolean
	/** For what the sample data does not have. */
	readonly change?: (ports: Ports) => Ports
}

export function renderApp(path: string, options: Options = {}) {
	const {
		accountId,
		network,
		production = false,
		change = (ports) => ports,
	} = options
	const sandbox = createInstantSandbox()
	if (accountId) sandbox.signInAs(accountId)
	if (network) sandbox.setNetwork(network)

	const ports = change(createMemoryPorts(sandbox))
	const router = createAppRouter(
		production ? ports : { ...ports, sandbox },
		createMemoryHistory({ initialEntries: [path] }),
	)
	return { router, ...render(<App router={router} />) }
}
