import type { MemorySandbox } from '#/modules/sandbox/adapters/memory-sandbox'
import { NotFound } from '#/shared/domain/errors'
import { parseResources } from '#/shared/domain/resources'
import type { Quota } from '../domain/quota'
import type { QuotasPort } from '../domain/quotas.port'

const sampleQuotas: Readonly<Record<string, Quota>> = {
	'produit-web': {
		limit: parseResources({ memory: '32Gi', cpu: '16', storage: '500Gi' }),
		used: parseResources({ memory: '20Gi', cpu: '10', storage: '180Gi' }),
	},
	donnees: {
		limit: parseResources({ memory: '96Gi', cpu: '48', storage: '6000Gi' }),
		used: parseResources({ memory: '72Gi', cpu: '28', storage: '3200Gi' }),
	},
	innovation: {
		limit: parseResources({ memory: '16Gi', cpu: '8', storage: '200Gi' }),
		used: parseResources({ memory: '0', cpu: '0', storage: '0' }),
	},
}

interface Options {
	readonly sandbox: Pick<MemorySandbox, 'respond'>
}

export function createMemoryQuotas({ sandbox }: Options): QuotasPort {
	return {
		get: (team, signal) =>
			sandbox.respond(
				'quotas.get',
				() => {
					const quota = sampleQuotas[team]
					if (!quota) throw new NotFound()
					return quota
				},
				signal,
			),
	}
}
