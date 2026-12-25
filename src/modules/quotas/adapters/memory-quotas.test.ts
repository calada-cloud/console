import { createMemoryPorts } from '#/app/container'
import { createInstantSandbox } from '#/app/testing/instant-sandbox'
import { organizationId, teamId } from '#/shared/domain/identifiers'
import { describeQuotasPort } from './quotas-port.contract'

describeQuotasPort('memory', () => ({
	port: createMemoryPorts(createInstantSandbox()).quotas,
	team: teamId('donnees'),
	organization: organizationId('exemple'),
}))
