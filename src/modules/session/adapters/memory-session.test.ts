import { createInstantSandbox } from '#/app/testing/instant-sandbox'
import { createMemorySession, sampleUsers } from './memory-session'
import { describeSessionPort } from './session-port.contract'

describeSessionPort('memory', (role) => {
	sessionStorage.clear()
	const sandbox = createInstantSandbox()
	const user = sampleUsers.find((candidate) => candidate.role === role)
	if (user) sandbox.signInAs(user.id)
	return createMemorySession({ sandbox, storage: sessionStorage })
})
