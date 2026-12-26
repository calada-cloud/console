import {
	addResources,
	noResources,
	parseResources,
	type Resources,
} from '#/shared/domain/resources'

interface Quantities {
	readonly cpu: string
	readonly memory: string
	readonly storage: string
}

interface Access {
	readonly kind: string
	readonly id: string
	readonly name: string
	readonly role: string
}

export interface FakeService {
	readonly kind: string
	readonly project: string
	readonly name: string
	readonly version: string
	readonly copies: number
	readonly readyCopies: number
	readonly resources: Quantities
	readonly usage: object | null
	readonly availability: string
	readonly lastRequest: object
	readonly backup: object
	readonly createdAt: string
	readonly createdBy: object | null
	readonly endpoint: object | null
	readonly connection: object | null
	readonly access: {
		readonly state: string
		readonly items: readonly Access[]
	}
	readonly backups: readonly string[]
	readonly backupSettings: object
	readonly retainDays: number
	readonly restoredFrom: object | null
}

interface Deleted {
	readonly service: FakeService
	readonly deletedAt: Date
}

interface Body {
	readonly name: string
	readonly version: string
	readonly resources: Quantities
	readonly role: string
	readonly restoreFrom?: { readonly name: string; readonly at: string }
}

const person = { id: 'lea.martin@example.org', name: 'Léa Martin' }
const names: Readonly<Record<string, string>> = {
	'ines.robert': 'Inès Robert',
}
const limit = parseResources({ cpu: '16', memory: '32Gi', storage: '500Gi' })
const creationFields = [
	'kind',
	'name',
	'version',
	'resources',
	'copies',
	'backupSettings',
	'retainDays',
	'restoreFrom',
]
const day = 24 * 60 * 60_000

export const exampleDatabase: FakeService = {
	kind: 'database',
	project: 'boutique',
	name: 'boutique-db',
	version: '18',
	copies: 1,
	readyCopies: 1,
	resources: { cpu: '2', memory: '4Gi', storage: '50Gi' },
	usage: {
		cpu: '120m',
		memory: '1843Mi',
		storage: '12Gi',
		measuredAt: '2026-12-25T09:10:00Z',
	},
	availability: 'online',
	lastRequest: { state: 'applied', reason: null },
	backup: { state: 'confirmed', lastBackupAt: '2026-12-25T03:00:00Z' },
	createdAt: '2026-11-03T08:20:11Z',
	createdBy: { id: 'karim.haddad@example.org', name: 'Karim Haddad' },
	endpoint: { host: 'boutique-db-rw.boutique.svc', port: 5432 },
	connection: {
		host: 'boutique-db.boutique.db.example.org',
		port: 5432,
		database: 'app',
		issuer: 'https://id.example.org/realms/calada',
		clientId: 'psql',
	},
	access: {
		state: 'confirmed',
		items: [
			{
				kind: 'Application',
				id: 'boutique-api',
				name: 'boutique-api',
				role: 'write',
			},
			{ kind: 'User', ...person, role: 'read' },
		],
	},
	backups: ['2026-12-25T03:00:00Z', '2026-12-24T03:00:00Z'],
	backupSettings: { enabled: true, schedule: '0 3 * * *', retentionDays: 14 },
	retainDays: 7,
	restoredFrom: null,
}

export function createFakeServicesApi(
	initial: readonly FakeService[] = [exampleDatabase],
): typeof fetch {
	const projects = ['boutique', 'prototype']
	let services = [...initial]
	let deleted: readonly Deleted[] = []

	const inProject = (project: string) =>
		services.filter((service) => service.project === project)
	const reservedBy = ({ resources, copies }: FakeService): Resources => {
		const one = parseResources(resources)
		return {
			memory: one.memory * copies,
			cpu: one.cpu * copies,
			storage: one.storage * copies,
		}
	}
	const exceedsQuota = (added: Resources, replaced?: FakeService) => {
		const used = [...services, ...deleted.map(({ service }) => service)]
			.filter((service) => service !== replaced)
			.map(reservedBy)
			.reduce(addResources, noResources)
		const total = addResources(used, added)
		return (
			total.memory > limit.memory ||
			total.cpu > limit.cpu ||
			total.storage > limit.storage
		)
	}
	const store = (service: FakeService) => {
		services = [...services.filter((s) => s.name !== service.name), service]
	}
	const starting = (service: FakeService): FakeService => ({
		...service,
		availability: 'starting',
		readyCopies: 0,
		lastRequest: { state: 'pending', reason: null },
		access: { state: 'unconfirmed', items: [] },
		connection: null,
	})

	const create = (project: string, body: Body) => {
		if (
			!body.version ||
			Object.keys(body).some((field) => !creationFields.includes(field))
		)
			return failure(400, 'invalid_request', { fields: [] })
		if (inProject(project).some(({ name }) => name === body.name))
			return failure(409, 'name_taken', { takenBy: 'service' })
		if (deleted.some(({ service }) => service.name === body.name))
			return failure(409, 'name_taken', { takenBy: 'deleted_service' })
		const source = inProject(project).find(
			({ name }) => name === body.restoreFrom?.name,
		)
		const until = Date.parse(body.restoreFrom?.at ?? '')
		if (
			body.restoreFrom &&
			!source?.backups.some((backup) => Date.parse(backup) <= until)
		)
			return failure(409, 'backup_missing')
		if (exceedsQuota(parseResources(body.resources)))
			return failure(409, 'quota_exceeded', { quota: {} })
		const created = starting({
			...exampleDatabase,
			project,
			name: body.name,
			version: body.version,
			resources: body.resources,
			usage: null,
			backup: { state: 'unconfirmed', lastBackupAt: null },
			createdBy: person,
			endpoint: null,
			backups: [],
		})
		store(created)
		return Response.json(created, { status: 201 })
	}

	const update = (service: FakeService, { resources }: Body) => {
		const next = { ...service, resources }
		if (
			parseResources(resources).storage <
			parseResources(service.resources).storage
		)
			return failure(409, 'storage_shrink')
		if (exceedsQuota(reservedBy(next), service))
			return failure(409, 'quota_exceeded', { quota: {} })
		store(next)
		return Response.json(next)
	}

	const remove = (service: FakeService) => {
		services = services.filter((candidate) => candidate !== service)
		deleted = [{ service, deletedAt: new Date() }, ...deleted]
		return new Response(null, { status: 204 })
	}

	const changeAccess = (
		service: FakeService,
		kind: string,
		id: string,
		role: string | undefined,
	) => {
		const others = service.access.items.filter(
			(access) => access.kind !== kind || access.id !== id,
		)
		const granted = role ? [{ kind, id, name: names[id] ?? id, role }] : []
		store({
			...service,
			access: { state: 'confirmed', items: [...others, ...granted] },
		})
		return new Response(null, { status: 204 })
	}

	const listDeleted = (project: string) =>
		Response.json({
			items: deleted
				.filter(({ service }) => service.project === project)
				.map(({ service, deletedAt }) => ({
					kind: service.kind,
					project,
					name: service.name,
					version: service.version,
					copies: service.copies,
					resources: service.resources,
					deletedAt: deletedAt.toISOString(),
					recoverableUntil: new Date(
						deletedAt.getTime() + service.retainDays * day,
					).toISOString(),
				})),
		})

	const recover = (project: string, name: string) => {
		const found = deleted.find(
			({ service }) => service.project === project && service.name === name,
		)
		if (!found) return failure(404, 'not_found')
		deleted = deleted.filter((entry) => entry !== found)
		const recovered = starting(found.service)
		store(recovered)
		return Response.json(recovered, { status: 201 })
	}

	return async (input, init) => {
		init?.signal?.throwIfAborted()
		const method = init?.method ?? 'GET'
		const body = JSON.parse(String(init?.body ?? '{}')) as Body
		const [root, project = '', collection, name, action, kind, id] = new URL(
			String(input),
		).pathname
			.split('/')
			.slice(3)
			.map(decodeURIComponent)

		if (root === 'services') return Response.json({ items: services })
		if (!projects.includes(project)) return failure(404, 'not_found')
		if (collection === 'deleted-services')
			return name ? recover(project, name) : listDeleted(project)
		if (!name)
			return method === 'POST'
				? create(project, body)
				: Response.json({ items: inProject(project) })
		const service = inProject(project).find((s) => s.name === name)
		if (!service) return failure(404, 'not_found')
		if (action === 'access' && kind && id)
			return changeAccess(
				service,
				kind,
				id,
				method === 'PUT' ? body.role : undefined,
			)
		if (method === 'PATCH') return update(service, body)
		if (method === 'DELETE') return remove(service)
		return Response.json(service)
	}
}

function failure(status: number, code: string, details: object = {}): Response {
	return Response.json({ code, message: code, status, details }, { status })
}
