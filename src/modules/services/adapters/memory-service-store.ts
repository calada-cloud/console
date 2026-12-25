import { NotFound } from '#/shared/domain/errors'
import {
	type ProjectId,
	projectId,
	type ServiceName,
} from '#/shared/domain/identifiers'
import type { PlacedService, Service } from '../domain/service'
import {
	ready,
	type StoredService,
	sampleServices,
} from './memory-service-samples'

export type { StoredService }

export interface MemoryServiceStore {
	list(project: ProjectId): readonly Service[]
	everywhere(): readonly PlacedService[]
	get(project: ProjectId, name: ServiceName): StoredService
	/** Adds a service that starts, then goes online after a while. */
	start(
		project: ProjectId,
		stored: Pick<StoredService, 'service' | 'createdBy' | 'version'>,
	): void
	replace(project: ProjectId, name: ServiceName, stored: StoredService): void
	remove(project: ProjectId, name: ServiceName): void
	addProject(project: ProjectId): void
	removeProject(project: ProjectId): void
	/** Takes back what a person was given on the services of a project. */
	removeAccess(project: ProjectId, person: string): void
}

const startupTime = 15_000

export function createMemoryServiceStore(): MemoryServiceStore {
	const servicesByProject: Record<string, readonly StoredService[]> = {
		...sampleServices(new Date()),
	}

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
					backups: [],
					onlineAt: Date.now() + startupTime,
				},
			]
		},
		replace: (project, name, replacement) => {
			const replaced = get(project, name)
			servicesByProject[project] = all(project).map((stored) =>
				stored.service.name === replaced.service.name ? replacement : stored,
			)
		},
		remove: (project, name) => {
			const removed = get(project, name)
			servicesByProject[project] = all(project).filter(
				({ service }) => service.name !== removed.service.name,
			)
		},
		addProject: (project) => {
			servicesByProject[project] = []
		},
		removeProject: (project) => {
			delete servicesByProject[project]
		},
		removeAccess: (project, person) => {
			servicesByProject[project] = all(project).map((stored) => ({
				...stored,
				access: stored.access.filter(
					({ beneficiary: { kind, id } }) => kind !== 'member' || id !== person,
				),
			}))
		},
	}
}

function settled(stored: StoredService): StoredService {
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
