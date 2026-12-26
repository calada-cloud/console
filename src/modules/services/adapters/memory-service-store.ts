import { NotFound } from '#/shared/domain/errors'
import {
	type ProjectId,
	projectId,
	type ServiceName,
} from '#/shared/domain/identifiers'
import type { Grant } from '../domain/access'
import type { PlacedService, Service } from '../domain/service'
import {
	ready,
	type StoredService,
	sampleServices,
} from './memory-service-samples'

export type { StoredService }

interface DeletedEntry {
	readonly stored: StoredService
	readonly deletedAt: Date
	readonly eraseAt: Date
}

export interface MemoryServiceStore {
	list(project: ProjectId): readonly Service[]
	everywhere(): readonly PlacedService[]
	get(project: ProjectId, name: ServiceName): StoredService
	/** Adds a service that starts, then goes online after a while. */
	start(
		project: ProjectId,
		stored: Pick<
			StoredService,
			'service' | 'createdBy' | 'version' | 'backups'
		>,
	): void
	replace(project: ProjectId, name: ServiceName, stored: StoredService): void
	/** The platform confirms the new list after a while. */
	changeAccess(
		project: ProjectId,
		name: ServiceName,
		access: readonly Grant[],
	): void
	/** Its data stays for this number of days. */
	remove(project: ProjectId, name: ServiceName, retainDays: number): void
	/** The deleted services whose data still exists, the last deleted first. */
	deleted(project: ProjectId): readonly DeletedEntry[]
	/** Takes a service out of the deleted ones. */
	takeDeleted(project: ProjectId, name: ServiceName): StoredService
	addProject(project: ProjectId): void
	removeProject(project: ProjectId): void
	/** Takes back what a person was given, and gives the services they lose. */
	removeAccess(project: ProjectId, person: string): readonly ServiceName[]
}

const startupTime = 15_000
const confirmationTime = 4_000
const day = 24 * 60 * 60_000

export function createMemoryServiceStore(): MemoryServiceStore {
	const servicesByProject: Record<string, readonly StoredService[]> = {
		...sampleServices(new Date()),
	}
	const deletedByProject = new Map<ProjectId, readonly DeletedEntry[]>()

	const all = (project: ProjectId) => {
		const services = servicesByProject[project]
		if (!services) throw new NotFound()
		return services.map(settled)
	}
	const get = (project: ProjectId, name: ServiceName) => {
		const stored = all(project).find(({ service }) => service.name === name)
		if (!stored) throw new NotFound()
		return stored
	}

	const deleted = (project: ProjectId) =>
		(deletedByProject.get(project) ?? []).filter(
			({ eraseAt }) => eraseAt.getTime() > Date.now(),
		)

	const replace: MemoryServiceStore['replace'] = (
		project,
		name,
		replacement,
	) => {
		const replaced = get(project, name)
		servicesByProject[project] = all(project).map((stored) =>
			stored.service.name === replaced.service.name ? replacement : stored,
		)
	}

	return {
		list: (project) => all(project).map(({ service }) => service),
		everywhere: () =>
			Object.keys(servicesByProject)
				.map(projectId)
				.flatMap((project) =>
					all(project).map(({ service }) => ({ project, service })),
				),
		get,
		start: (project, stored) => {
			servicesByProject[project] = [
				...all(project),
				{
					...stored,
					access: [],
					onlineAt: Date.now() + startupTime,
				},
			]
		},
		replace,
		changeAccess: (project, name, access) =>
			replace(project, name, {
				...get(project, name),
				access,
				accessConfirmedAt: Date.now() + confirmationTime,
			}),
		remove: (project, name, retainDays) => {
			const removed = get(project, name)
			const deletedAt = new Date()
			deletedByProject.set(project, [
				{
					stored: removed,
					deletedAt,
					eraseAt: new Date(deletedAt.getTime() + retainDays * day),
				},
				...deleted(project),
			])
			servicesByProject[project] = all(project).filter(
				({ service }) => service.name !== removed.service.name,
			)
		},
		deleted,
		takeDeleted: (project, name) => {
			const entries = deleted(project)
			const taken = entries.find(({ stored }) => stored.service.name === name)
			if (!taken) throw new NotFound()
			deletedByProject.set(
				project,
				entries.filter((entry) => entry !== taken),
			)
			return taken.stored
		},
		addProject: (project) => {
			servicesByProject[project] = []
		},
		removeProject: (project) => {
			delete servicesByProject[project]
			deletedByProject.delete(project)
		},
		removeAccess: (project, person) => {
			const isTheirs = ({ beneficiary: { kind, id } }: Grant) =>
				kind === 'member' && id === person
			const before = all(project)
			servicesByProject[project] = before.map((stored) => ({
				...stored,
				access: stored.access.filter((grant) => !isTheirs(grant)),
			}))
			return before
				.filter(({ access }) => access.some(isTheirs))
				.map(({ service }) => service.name)
		},
	}
}

function settled(stored: StoredService): StoredService {
	const current = online(stored)
	const { accessConfirmedAt, ...confirmed } = current
	return accessConfirmedAt === undefined || accessConfirmedAt > Date.now()
		? current
		: confirmed
}

function online(stored: StoredService): StoredService {
	const { onlineAt, ...started } = stored
	if (onlineAt === undefined || onlineAt > Date.now()) return stored
	const { service } = stored
	return {
		...started,
		compute: {
			memory: Math.round(service.resources.memory * 0.1),
			cpu: Math.round(service.resources.cpu * 0.05),
		},
		service: {
			...service,
			conditions: service.conditions.map((condition) =>
				condition.type === 'Ready' ? ready : condition,
			),
		},
	}
}
