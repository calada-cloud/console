import { createMemoryPorts } from '#/app/container'
import { createInstantSandbox } from '#/app/testing/instant-sandbox'
import { projectId } from '#/shared/domain/identifiers'
import { describeAuditPort } from './audit-port.contract'

describeAuditPort('memory', () => ({
	port: createMemoryPorts(createInstantSandbox()).audit,
	project: projectId('boutique'),
}))
