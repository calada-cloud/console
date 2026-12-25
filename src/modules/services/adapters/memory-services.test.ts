import { createInstantSandbox } from '#/app/testing/instant-sandbox'
import { projectId } from '#/shared/domain/identifiers'
import { createMemoryServices } from './memory-services'
import { describeServicesPort } from './services-port.contract'

describeServicesPort('memory', () => ({
	port: createMemoryServices({
		sandbox: createInstantSandbox(),
	}),
	project: projectId('boutique'),
	emptyProject: projectId('prototype'),
}))
