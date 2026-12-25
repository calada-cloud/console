import type { MemorySandbox } from '#/modules/sandbox/adapters/memory-sandbox'
import type { MemoryServiceStore } from '#/modules/services/adapters/memory-service-store'
import { NotFound } from '#/shared/domain/errors'
import {
	type ProjectId,
	projectId,
	serviceName,
} from '#/shared/domain/identifiers'
import {
	addResources,
	noResources,
	parseResources,
	type Resources,
} from '#/shared/domain/resources'
import type { Consumer, Quota } from '../domain/quota'
import type { QuotasPort } from '../domain/quotas.port'

interface SampleTeam {
	readonly limit: Resources
	readonly project: ProjectId
	readonly otherConsumers: readonly Consumer[]
}

const warehouse = projectId('entrepot')

const sampleTeams: Readonly<Record<string, SampleTeam>> = {
	'produit-web': {
		limit: parseResources({ memory: '32Gi', cpu: '16', storage: '500Gi' }),
		project: projectId('boutique'),
		otherConsumers: [],
	},
	donnees: {
		limit: parseResources({ memory: '96Gi', cpu: '48', storage: '6000Gi' }),
		project: projectId('ventes'),
		otherConsumers: [
			{
				project: warehouse,
				service: serviceName('entrepot-db'),
				resources: parseResources({
					memory: '32Gi',
					cpu: '12',
					storage: '2000Gi',
				}),
			},
			{
				project: warehouse,
				service: serviceName('analyses-db'),
				resources: parseResources({
					memory: '16Gi',
					cpu: '8',
					storage: '750Gi',
				}),
			},
			{
				project: warehouse,
				service: serviceName('import-nuit'),
				resources: parseResources({ memory: '2Gi', cpu: '1', storage: '0' }),
			},
		],
	},
	innovation: {
		limit: parseResources({ memory: '16Gi', cpu: '8', storage: '200Gi' }),
		project: projectId('prototype'),
		otherConsumers: [],
	},
}

export interface MemoryQuotas extends QuotasPort {
	ofProject(project: ProjectId): Quota
}

interface Options {
	readonly sandbox: Pick<MemorySandbox, 'respond'>
	readonly store: Pick<MemoryServiceStore, 'list'>
}

export function createMemoryQuotas({ sandbox, store }: Options): MemoryQuotas {
	const quotaOf = (team: SampleTeam | undefined): Quota => {
		if (!team) throw new NotFound()
		const consumers = [
			...store.list(team.project).map(({ name, resources }) => ({
				project: team.project,
				service: name,
				resources,
			})),
			...team.otherConsumers,
		]
		return {
			limit: team.limit,
			used: consumers
				.map(({ resources }) => resources)
				.reduce(addResources, noResources),
			consumers,
		}
	}

	return {
		get: (team, signal) =>
			sandbox.respond('quotas.get', () => quotaOf(sampleTeams[team]), signal),
		ofProject: (project) =>
			quotaOf(
				Object.values(sampleTeams).find((team) => team.project === project),
			),
	}
}
