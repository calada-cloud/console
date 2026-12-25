import type { MemoryAudit } from '#/modules/audit/adapters/memory-audit'
import type { MemorySandbox } from '#/modules/sandbox/adapters/memory-sandbox'
import type { MemoryServiceStore } from '#/modules/services/adapters/memory-service-store'
import type { MemoryDirectory } from '#/modules/teams/adapters/memory-directory'
import { NotFound } from '#/shared/domain/errors'
import type { ProjectId, TeamId } from '#/shared/domain/identifiers'
import {
	parseBytes,
	parseResources,
	type Resources,
	resourceKinds,
	sumResources,
} from '#/shared/domain/resources'
import {
	LimitRefused,
	limitProblem,
	type Quota,
	startingLimit,
	toDistribute,
} from '../domain/quota'
import type { QuotasPort } from '../domain/quotas.port'
import type { Rule } from '../domain/rules'

const sampleLimits: Readonly<Record<string, Resources>> = {
	'produit-web': parseResources({
		memory: '32Gi',
		cpu: '16',
		storage: '500Gi',
	}),
	donnees: parseResources({ memory: '96Gi', cpu: '48', storage: '6000Gi' }),
	recherche: parseResources({ memory: '64Gi', cpu: '24', storage: '3000Gi' }),
	interne: parseResources({ memory: '32Gi', cpu: '16', storage: '1000Gi' }),
}

const defaultRules: readonly Rule[] = [
	{
		subject: 'db',
		mode: 'limited',
		maximum: { resource: 'memory', amount: parseBytes('16Gi') },
	},
	{
		subject: 'storage',
		mode: 'free',
		maximum: { resource: 'storage', amount: parseBytes('200Gi') },
	},
	{
		subject: 'app',
		mode: 'free',
		maximum: { resource: 'memory', amount: parseBytes('8Gi') },
	},
	{ subject: 'gpu', mode: 'on-request' },
]

export interface MemoryQuotas extends QuotasPort {
	ofProject(project: ProjectId): Quota
	rulesOfProject(project: ProjectId): readonly Rule[]
	/** Gives its first quota to a new team. */
	open(team: TeamId): void
}

interface Options {
	readonly sandbox: Pick<MemorySandbox, 'respond'>
	readonly store: Pick<MemoryServiceStore, 'list'>
	readonly directory: Pick<MemoryDirectory, 'teams' | 'team' | 'teamOf'>
	readonly audit: Pick<MemoryAudit, 'recordTeam'>
	/** What the machines offer in all. */
	readonly capacity: Resources
}

export function createMemoryQuotas({
	sandbox,
	store,
	directory,
	audit,
	capacity,
}: Options): MemoryQuotas {
	const limits = new Map(Object.entries(sampleLimits))
	const rules = new Map<TeamId, readonly Rule[]>()

	const quotaOf = (id: TeamId): Quota => {
		const consumers = directory.team(id).projects.flatMap(({ id: project }) =>
			store.list(project).map(({ name, resources }) => ({
				project,
				service: name,
				resources,
			})),
		)
		const limit = limits.get(id)
		if (!limit) throw new NotFound()
		return {
			limit,
			used: sumResources(consumers.map(({ resources }) => resources)),
			consumers,
		}
	}
	const rulesOf = (id: TeamId) =>
		rules.get(directory.team(id).id) ?? defaultRules
	const free = () =>
		toDistribute(
			capacity,
			directory
				.teams()
				.filter(({ id }) => limits.has(id))
				.map(({ id }) => quotaOf(id)),
		)

	return {
		get: (team, signal) =>
			sandbox.respond('quotas.get', () => quotaOf(team), signal),
		everyTeam: (signal) =>
			sandbox.respond(
				'quotas.everyTeam',
				() =>
					directory.teams().map(({ id }) => ({ team: id, quota: quotaOf(id) })),
				signal,
			),
		setLimit: (team, limit) =>
			sandbox.respond('quotas.setLimit', () => {
				const quota = quotaOf(team)
				const available = free()
				if (
					resourceKinds.some((kind) =>
						limitProblem(quota, available, limit[kind], kind),
					)
				)
					throw new LimitRefused()
				limits.set(team, limit)
				audit.recordTeam(directory.team(team).name, {
					action: 'quota.update',
					outcome: 'allowed',
				})
			}),
		rules: (team, signal) =>
			sandbox.respond('quotas.rules', () => rulesOf(team), signal),
		setRule: (team, subject, mode) =>
			sandbox.respond('quotas.setRule', () => {
				rules.set(
					team,
					rulesOf(team).map((rule) =>
						rule.mode !== 'on-request' && rule.subject === subject
							? { ...rule, mode }
							: rule,
					),
				)
				audit.recordTeam(directory.team(team).name, {
					action: 'rules.update',
					outcome: 'allowed',
				})
			}),
		ofProject: (project) => quotaOf(directory.teamOf(project).id),
		rulesOfProject: (project) => rulesOf(directory.teamOf(project).id),
		open: (team) => {
			limits.set(team, startingLimit(free()))
		},
	}
}
