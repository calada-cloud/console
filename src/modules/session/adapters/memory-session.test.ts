import { createMemoryPorts } from '#/app/container'
import { createInstantSandbox } from '#/app/testing/instant-sandbox'
import { sampleUsers } from './memory-session'
import { describeSessionPort } from './session-port.contract'

describeSessionPort('memory', (role) => {
	sessionStorage.clear()
	const sandbox = createInstantSandbox()
	const user = sampleUsers.find((candidate) => candidate.role === role)
	if (user) sandbox.signInAs(user.id)
	return createMemoryPorts(sandbox).session
})
