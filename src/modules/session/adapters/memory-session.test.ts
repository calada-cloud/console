import { createMemorySandbox } from '#/modules/sandbox/adapters/memory-sandbox'
import { createMemorySession, sampleUsers } from './memory-session'
import { describeSessionPort } from './session-port.contract'

describeSessionPort('memory', (role) => {
	sessionStorage.clear()
	const sandbox = createMemorySandbox({
		accounts: sampleUsers,
		storage: sessionStorage,
		delays: { normal: 0, slow: 0, failing: 0 },
	})
	const user = sampleUsers.find((candidate) => candidate.role === role)
	if (user) sandbox.signInAs(user.id)
	return createMemorySession({ sandbox, storage: sessionStorage })
})
