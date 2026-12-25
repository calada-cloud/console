import { describe, expect, it } from 'vitest'
import { NotFound } from '#/shared/domain/errors'
import {
	type ProjectId,
	projectId,
	type ServiceName,
	serviceName,
} from '#/shared/domain/identifiers'
import { parseResources } from '#/shared/domain/resources'
import {
	type CreateService,
	NameTaken,
	QuotaExceeded,
} from '../domain/create-service'
import { StorageShrink } from '../domain/resize'
import { availabilityOf } from '../domain/service'
import { type ServiceKind, serviceKinds } from '../domain/service-kind'
import type { ServicesPort } from '../domain/services.port'

interface Fixture {
	readonly port: ServicesPort
	readonly project: ProjectId
	readonly emptyProject: ProjectId
	/** A database of `project` with an access and two confirmed backups. */
	readonly database: ServiceName
}

const request: CreateService = {
	kind: 'db',
	name: serviceName('commandes-db'),
	resources: parseResources({ memory: '4Gi', cpu: '2', storage: '50Gi' }),
	settings: { version: '18', backup: true },
}

export function describeServicesPort(
	adapter: string,
	createFixture: () => Fixture,
	kinds: readonly ServiceKind[] = serviceKinds,
): void {
	describe(`ServicesPort: ${adapter}`, () => {
		it('lists the services of a project under unique names', async () => {
			const { port, project } = createFixture()

			const names = (await port.list(project)).map(({ name }) => name)

			expect(names.length).toBeGreaterThan(0)
			expect(new Set(names).size).toBe(names.length)
		})

		it('says whether each service is ready', async () => {
			const { port, project } = createFixture()

			for (const { conditions } of await port.list(project))
				expect(conditions).toContainEqual(
					expect.objectContaining({ type: 'Ready' }),
				)
		})

		it('returns an empty list for a new project', async () => {
			const { port, emptyProject } = createFixture()

			expect(await port.list(emptyProject)).toEqual([])
		})

		it('refuses an unknown project', async () => {
			await expect(
				createFixture().port.list(projectId('unknown')),
			).rejects.toThrow(NotFound)
		})

		it.each(kinds)('creates a service of type %s that starts', async (kind) => {
			const { port, project } = createFixture()

			const created = await port.create(project, { ...request, kind })

			expect(created).toMatchObject({
				kind,
				name: request.name,
				resources: request.resources,
			})
			expect(availabilityOf(created)).toEqual({ state: 'starting' })
			expect(await port.list(project)).toContainEqual(created)
		})

		it('refuses a name already used in the project', async () => {
			const { port, project } = createFixture()
			await port.create(project, request)
			const before = await port.list(project)

			await expect(port.create(project, request)).rejects.toThrow(NameTaken)
			expect(await port.list(project)).toEqual(before)
		})

		it('refuses a service over the quota', async () => {
			const { port, project } = createFixture()
			const before = await port.list(project)
			const resources = parseResources({
				memory: '100Ti',
				cpu: '2',
				storage: '50Gi',
			})

			await expect(
				port.create(project, { ...request, resources }),
			).rejects.toThrow(QuotaExceeded)
			expect(await port.list(project)).toEqual(before)
		})

		it('creates nothing in an unknown project', async () => {
			await expect(
				createFixture().port.create(projectId('unknown'), request),
			).rejects.toThrow(NotFound)
		})

		it('gives the details of a service', async () => {
			const { port, project, database } = createFixture()

			const { service, createdBy, backups } = await port.get(project, database)

			expect(service.name).toBe(database)
			expect(createdBy).not.toBe('')
			expect(backups).toEqual(
				backups.toSorted((a, b) => a.getTime() - b.getTime()),
			)
		})

		it('gives access, with one role per beneficiary', async () => {
			const { port, project, database } = createFixture()
			const beneficiary = {
				kind: 'member',
				id: 'ines.robert',
				name: 'Inès Robert',
			} as const
			const { access } = await port.get(project, database)

			await port.grantAccess(project, database, { beneficiary, role: 'read' })
			await port.grantAccess(project, database, { beneficiary, role: 'write' })

			expect((await port.get(project, database)).access).toEqual([
				...access,
				{ beneficiary, role: 'write' },
			])
		})

		it('lists the services of every project with their project', async () => {
			const { port, project } = createFixture()

			const placed = (await port.everywhere())
				.filter((candidate) => candidate.project === project)
				.map(({ service }) => service)

			expect(placed).toEqual(await port.list(project))
		})

		it('revokes an access and leaves the others', async () => {
			const { port, project, database } = createFixture()
			const { access } = await port.get(project, database)
			const [revoked, ...others] = access
			if (!revoked) throw new Error('The database needs an access')

			await port.revokeAccess(project, database, revoked.beneficiary)

			expect((await port.get(project, database)).access).toEqual(others)
		})

		it('resizes a service', async () => {
			const { port, project, database } = createFixture()
			const { service } = await port.get(project, database)
			const resources = { ...service.resources, memory: 4096 }

			await port.resize(project, database, resources)

			expect((await port.get(project, database)).service.resources).toEqual(
				resources,
			)
		})

		it('never shrinks a disk and never goes over the quota', async () => {
			const { port, project, database } = createFixture()
			const { service } = await port.get(project, database)
			const { resources } = service

			await expect(
				port.resize(project, database, {
					...resources,
					storage: resources.storage - 1,
				}),
			).rejects.toThrow(StorageShrink)
			await expect(
				port.resize(project, database, {
					...resources,
					memory: 100 * 1024 * 1024,
				}),
			).rejects.toThrow(QuotaExceeded)
			expect((await port.get(project, database)).service.resources).toEqual(
				resources,
			)
		})

		it('restores a backup in a new database that nobody can use yet', async () => {
			const { port, project, database } = createFixture()
			const source = await port.get(project, database)
			const [backupAt = new Date(0)] = source.backups
			const name = serviceName('copie-db')

			const copy = await port.restore(project, database, { name, backupAt })

			expect(copy).toMatchObject({
				kind: 'db',
				name,
				resources: source.service.resources,
			})
			expect(availabilityOf(copy)).toEqual({ state: 'starting' })
			expect((await port.get(project, name)).access).toEqual([])
			expect(await port.get(project, database)).toEqual(source)
		})

		it('refuses to restore under a used name or from an unknown backup', async () => {
			const { port, project, database } = createFixture()
			const [backupAt = new Date(0)] = (await port.get(project, database))
				.backups

			await expect(
				port.restore(project, database, { name: database, backupAt }),
			).rejects.toThrow(NameTaken)
			await expect(
				port.restore(project, database, {
					name: serviceName('copie-db'),
					backupAt: new Date(0),
				}),
			).rejects.toThrow(NotFound)
		})

		it('deletes a service', async () => {
			const { port, project, database } = createFixture()

			await port.delete(project, database)

			expect((await port.list(project)).map(({ name }) => name)).not.toContain(
				database,
			)
			await expect(port.get(project, database)).rejects.toThrow(NotFound)
		})

		it('lists the deleted services, the last deleted first', async () => {
			const { port, project, database } = createFixture()
			const files = serviceName('exports')
			const kind = kinds.find((creatable) => creatable !== 'db') ?? 'db'
			await port.create(project, { ...request, kind, name: files })
			expect(await port.listDeleted(project)).toEqual([])

			await port.delete(project, database)
			await port.delete(project, files)

			const deleted = await port.listDeleted(project)
			expect(deleted).toMatchObject([
				{ kind, name: files },
				{ kind: 'db', name: database },
			])
			for (const { deletedAt, recoverableUntil } of deleted)
				if (recoverableUntil)
					expect(recoverableUntil.getTime()).toBeGreaterThan(
						deletedAt.getTime(),
					)
		})

		it('recovers a deleted service without its access', async () => {
			const { port, project, database } = createFixture()
			const { service, createdBy, version } = await port.get(project, database)
			await port.delete(project, database)

			const recovered = await port.recover(project, database)

			expect(availabilityOf(recovered)).toEqual({ state: 'starting' })
			const details = await port.get(project, database)
			expect(details).toMatchObject({ createdBy, version, access: [] })
			expect(details.service).toMatchObject({
				kind: service.kind,
				resources: service.resources,
				usage: service.usage,
			})
			expect(await port.listDeleted(project)).toEqual([])
		})

		it('refuses to recover a service that is not deleted', async () => {
			const { port, project, database } = createFixture()

			await expect(port.recover(project, database)).rejects.toThrow(NotFound)
		})

		it('refuses every action on an unknown service', async () => {
			const { port, project } = createFixture()
			const unknown = serviceName('unknown')

			await expect(port.get(project, unknown)).rejects.toThrow(NotFound)
			await expect(port.delete(project, unknown)).rejects.toThrow(NotFound)
			await expect(
				port.resize(project, unknown, request.resources),
			).rejects.toThrow(NotFound)
			await expect(
				port.grantAccess(project, unknown, {
					beneficiary: { kind: 'member', id: 'x', name: 'X' },
					role: 'read',
				}),
			).rejects.toThrow(NotFound)
		})
	})
}
