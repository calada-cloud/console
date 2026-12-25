import { createInstantSandbox } from '#/app/testing/instant-sandbox'
import { teamId } from '#/shared/domain/identifiers'
import { createMemoryQuotas } from './memory-quotas'
import { describeQuotasPort } from './quotas-port.contract'

describeQuotasPort('memory', () => ({
	port: createMemoryQuotas({
		sandbox: createInstantSandbox(),
	}),
	team: teamId('produit-web'),
}))
