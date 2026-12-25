import { createInstantSandbox } from '#/app/testing/instant-sandbox'
import { projectId } from '#/shared/domain/identifiers'
import { describeAuditPort } from './audit-port.contract'
import { createMemoryAudit } from './memory-audit'

describeAuditPort('memory', () => ({
	port: createMemoryAudit({
		sandbox: createInstantSandbox(),
	}),
	project: projectId('boutique'),
}))
