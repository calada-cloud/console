import {
	createMemorySandbox,
	type MemorySandbox,
} from '#/modules/sandbox/adapters/memory-sandbox'
import { sampleUsers } from '#/modules/session/adapters/memory-session'

export function createInstantSandbox(): MemorySandbox {
	return createMemorySandbox({
		accounts: sampleUsers,
		storage: sessionStorage,
		delays: { normal: 0, slow: 400, failing: 0 },
	})
}
