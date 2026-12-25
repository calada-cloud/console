import type { MemoryAudit } from '#/modules/audit/adapters/memory-audit'
import type { MemorySandbox } from '#/modules/sandbox/adapters/memory-sandbox'
import type { MemoryServiceStore } from '#/modules/services/adapters/memory-service-store'
import type { Service } from '#/modules/services/domain/service'
import type { MemoryDirectory } from '#/modules/teams/adapters/memory-directory'
import { NotFound } from '#/shared/domain/errors'
import type {
	OrganizationId,
	ProjectId,
	TeamId,
} from '#/shared/domain/identifiers'
import {
	noResources,
	parseBytes,
	parseResources,
	type Resources,
	resourceKinds,
	sumResources,
} from '#/shared/domain/resources'
import {
	type Allowance,
	LimitRefused,
	limitProblem,
	type OrganizationQuota,
	type Quota,
	sharedOut,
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

const sampleOrganizationLimits: Readonly<Record<string, Resources>> = {
	exemple: parseResources({ memory: '192Gi', cpu: '88', storage: '9000Gi' }),
	'exemple-labo': parseResources({
		memory: '96Gi',
		cpu: '28',
		storage: '4000Gi',
	}),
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
	readonly store: Pick<MemoryServiceStore, 'list' | 'deleted'>
	readonly directory: Pick<
		MemoryDirectory,
		'organizations' | 'organization' | 'teams' | 'team' | 'teamOf'
	>
	readonly audit: Pick<MemoryAudit, 'record'>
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
	const organizationLimits = new Map(Object.entries(sampleOrganizationLimits))
	const rules = new Map<TeamId, readonly Rule[]>()

	const quotaOf = (id: TeamId): Quota => {
		const consumersIn = (
			project: ProjectId,
			services: readonly Service[],
			deleted: boolean,
		) =>
			services.map(({ name, resources }) => ({
				project,
				service: name,
				deleted,
				resources,
			}))
		const consumers = directory.team(id).projects.flatMap(({ id: project }) => [
			...consumersIn(project, store.list(project), false),
			...consumersIn(
				project,
				store.deleted(project).map(({ stored }) => stored.service),
				true,
			),
		])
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
	const organizationQuotaOf = (id: OrganizationId): OrganizationQuota => ({
		organization: directory.organization(id).id,
		limit: organizationLimits.get(id) ?? noResources,
		teams: directory
			.teams()
			.filter(({ organization }) => organization.id === id)
			.filter((team) => limits.has(team.id))
			.map((team) => ({ team: team.id, quota: quotaOf(team.id) })),
	})
	const everyOrganization = () =>
		directory.organizations().map(({ id }) => organizationQuotaOf(id))

	/** What the organization of a team can still give. */
	const freeAround = (team: TeamId) => {
		const { limit, teams } = organizationQuotaOf(
			directory.team(team).organization.id,
		)
		return toDistribute(
			limit,
			teams.map(({ quota }) => quota.limit),
		)
	}
	const check = (allowance: Allowance, free: Resources, wanted: Resources) => {
		if (
			resourceKinds.some((kind) =>
				limitProblem(allowance, free, wanted[kind], kind),
			)
		)
			throw new LimitRefused()
	}

	return {
		get: (team, signal) =>
			sandbox.respond('quotas.get', () => quotaOf(team), signal),
		ofOrganization: (organization, signal) =>
			sandbox.respond(
				'quotas.ofOrganization',
				() => organizationQuotaOf(organization),
				signal,
			),
		everyOrganization: (signal) =>
			sandbox.respond('quotas.everyOrganization', everyOrganization, signal),
		setLimit: (id, limit) =>
			sandbox.respond('quotas.setLimit', () => {
				const team = directory.team(id)
				check(quotaOf(id), freeAround(id), limit)
				limits.set(id, limit)
				audit.record(team, {
					action: 'quota.update',
					outcome: 'allowed',
					team: team.name,
				})
			}),
		setOrganizationLimit: (id, limit) =>
			sandbox.respond('quotas.setOrganizationLimit', () => {
				check(
					sharedOut(organizationQuotaOf(id)),
					toDistribute(
						capacity,
						everyOrganization().map((organization) => organization.limit),
					),
					limit,
				)
				organizationLimits.set(id, limit)
				audit.record(
					{ organization: directory.organization(id) },
					{ action: 'organization_quota.update', outcome: 'allowed' },
				)
			}),
		rules: (team, signal) =>
			sandbox.respond('quotas.rules', () => rulesOf(team), signal),
		setRule: (id, subject, mode) =>
			sandbox.respond('quotas.setRule', () => {
				const team = directory.team(id)
				rules.set(
					id,
					rulesOf(id).map((rule) =>
						rule.mode !== 'on-request' && rule.subject === subject
							? { ...rule, mode }
							: rule,
					),
				)
				audit.record(team, {
					action: 'rule.update',
					outcome: 'allowed',
					team: team.name,
				})
			}),
		ofProject: (project) => quotaOf(directory.teamOf(project).id),
		rulesOfProject: (project) => rulesOf(directory.teamOf(project).id),
		open: (team) => {
			limits.set(team, startingLimit(freeAround(team)))
		},
	}
}
