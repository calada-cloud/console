import { describe, expect, it } from 'vitest'
import { NotFound } from '#/shared/domain/errors'
import {
	type ProjectId,
	projectId,
	serviceName,
} from '#/shared/domain/identifiers'
import { parseResources } from '#/shared/domain/resources'
import {
	type CreateService,
	NameTaken,
	QuotaExceeded,
} from '../domain/create-service'
import { availabilityOf } from '../domain/service'
import { serviceKinds } from '../domain/service-kind'
import type { ServicesPort } from '../domain/services.port'

interface Fixture {
	readonly port: ServicesPort
	readonly project: ProjectId
	readonly emptyProject: ProjectId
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

		it.each(serviceKinds)(
			'creates a service of type %s that starts',
			async (kind) => {
				const { port, project } = createFixture()

				const created = await port.create(project, { ...request, kind })

				expect(created).toMatchObject({
					kind,
					name: request.name,
					resources: request.resources,
				})
				expect(availabilityOf(created)).toEqual({ state: 'starting' })
				expect(await port.list(project)).toContainEqual(created)
			},
		)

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
	})
}
