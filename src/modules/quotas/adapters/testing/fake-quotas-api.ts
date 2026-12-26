import {
	parseResources,
	type Resources,
	resourceKinds,
	sumResources,
} from '#/shared/domain/resources'

interface Quantities {
	readonly cpu: string
	readonly memory: string
	readonly storage: string
}

interface Named {
	readonly id: string
	readonly name: string
}

interface Consumer {
	readonly project: string
	readonly kind: string
	readonly name: string
	readonly deleted: boolean
	readonly resources: Quantities
}

interface Rule {
	readonly kind: string
	readonly mode: string
	readonly maximum: object
}

interface Body {
	readonly limit: Quantities
	readonly mode: string
	readonly maximum?: object
}

export const exampleQuota = {
	team: { id: 'produit-web', name: 'Produit web' },
	limit: { cpu: '16', memory: '32Gi', storage: '500Gi' },
	used: { cpu: '5', memory: '10Gi', storage: '110Gi' },
	consumers: [
		{
			project: 'boutique',
			kind: 'database',
			name: 'boutique-db',
			deleted: false,
			resources: { cpu: '2', memory: '4Gi', storage: '50Gi' },
		},
		{
			project: 'boutique',
			kind: 'database',
			name: 'catalogue-db',
			deleted: false,
			resources: { cpu: '2', memory: '4Gi', storage: '40Gi' },
		},
		{
			project: 'boutique',
			kind: 'database',
			name: 'stats-db',
			deleted: true,
			resources: { cpu: '1', memory: '2Gi', storage: '20Gi' },
		},
	],
}

const dataQuota = {
	team: { id: 'donnees', name: 'Données' },
	limit: { cpu: '48', memory: '96Gi', storage: '6000Gi' },
	used: { cpu: '20', memory: '48Gi', storage: '2100Gi' },
	consumers: ['ventes-db', 'clients-db', 'stocks-db', 'entrepot-db'].map(
		(name): Consumer => ({
			project: 'ventes',
			kind: 'database',
			name,
			deleted: false,
			resources: { cpu: '5', memory: '12Gi', storage: '525Gi' },
		}),
	),
}

const labQuota = {
	team: { id: 'recherche', name: 'Recherche' },
	limit: { cpu: '8', memory: '16Gi', storage: '200Gi' },
	used: { cpu: '0', memory: '0', storage: '0' },
	consumers: [],
}

export const exampleRules: readonly Rule[] = [
	{ kind: 'database', mode: 'limited', maximum: { memory: '16Gi' } },
	{ kind: 'storage', mode: 'free', maximum: { storage: '200Gi' } },
]

const capacity = parseResources({
	cpu: '128',
	memory: '384Gi',
	storage: '20000Gi',
})

function bytes(mebibytes: number): string {
	return mebibytes === 0 ? '0' : `${mebibytes}Mi`
}

function quantities({ cpu, memory, storage }: Resources): Quantities {
	return { cpu: `${cpu}m`, memory: bytes(memory), storage: bytes(storage) }
}

export function createFakeQuotasApi(): typeof fetch {
	let quotas = [exampleQuota, dataQuota, labQuota]
	let organizations: readonly {
		readonly organization: Named
		readonly limit: Quantities
		readonly teams: readonly string[]
	}[] = [
		{
			organization: { id: 'exemple', name: 'Exemple' },
			limit: { cpu: '88', memory: '192Gi', storage: '9000Gi' },
			teams: ['donnees', 'produit-web'],
		},
		{
			organization: { id: 'exemple-labo', name: 'Exemple Labo' },
			limit: { cpu: '28', memory: '96Gi', storage: '4000Gi' },
			teams: ['recherche'],
		},
	]
	const rules = new Map(quotas.map(({ team }) => [team.id, exampleRules]))

	const quotasOf = (teams: readonly string[]) =>
		teams.flatMap((id) => quotas.filter(({ team }) => team.id === id))
	const givenTo = (teams: readonly string[]) =>
		sumResources(quotasOf(teams).map(({ limit }) => parseResources(limit)))
	const organizationBody = ({
		organization,
		limit,
		teams,
	}: (typeof organizations)[number]) => ({
		organization,
		limit,
		given: quantities(givenTo(teams)),
		teams: quotasOf(teams).map(({ team, limit, used, consumers }) => ({
			team,
			limit,
			used,
			services: consumers.filter(({ deleted }) => !deleted).length,
		})),
	})

	const refusalOf = (
		current: Resources,
		wanted: Resources,
		used: Resources,
		available: Resources,
	) => {
		const changed = resourceKinds.filter(
			(kind) => wanted[kind] !== current[kind],
		)
		if (changed.some((kind) => wanted[kind] < used[kind]))
			return failure(409, 'limit_below_usage', { used: quantities(used) })
		if (
			changed.some((kind) => wanted[kind] - current[kind] > available[kind])
		) {
			const added = (kind: keyof Resources) =>
				Math.max(0, wanted[kind] - current[kind])
			const lacking = (kind: keyof Resources) =>
				Math.max(0, added(kind) - available[kind])
			return failure(409, 'capacity_exceeded', {
				capacity: {
					available: quantities(available),
					requested: quantities({
						cpu: added('cpu'),
						memory: added('memory'),
						storage: added('storage'),
					}),
					missing: quantities({
						cpu: lacking('cpu'),
						memory: lacking('memory'),
						storage: lacking('storage'),
					}),
				},
			})
		}
		return undefined
	}
	const left = (total: Resources, given: Resources): Resources => ({
		cpu: Math.max(0, total.cpu - given.cpu),
		memory: Math.max(0, total.memory - given.memory),
		storage: Math.max(0, total.storage - given.storage),
	})

	const setTeamQuota = (id: string, { limit }: Body) => {
		const quota = quotas.find(({ team }) => team.id === id)
		const owner = organizations.find(({ teams }) => teams.includes(id))
		if (!quota || !owner) return failure(404, 'not_found')
		const refusal = refusalOf(
			parseResources(quota.limit),
			parseResources(limit),
			parseResources(quota.used),
			left(parseResources(owner.limit), givenTo(owner.teams)),
		)
		if (refusal) return refusal
		const changed = { ...quota, limit }
		quotas = quotas.map((other) => (other === quota ? changed : other))
		return Response.json(changed)
	}

	const setOrganizationQuota = (id: string, { limit }: Body) => {
		const found = organizations.find(
			({ organization }) => organization.id === id,
		)
		if (!found) return failure(404, 'not_found')
		const refusal = refusalOf(
			parseResources(found.limit),
			parseResources(limit),
			givenTo(found.teams),
			left(
				capacity,
				sumResources(organizations.map((other) => parseResources(other.limit))),
			),
		)
		if (refusal) return refusal
		const changed = { ...found, limit }
		organizations = organizations.map((other) =>
			other === found ? changed : other,
		)
		return Response.json(organizationBody(changed))
	}

	const setRule = (id: string, kind: string, { mode, maximum }: Body) => {
		const current = rules.get(id) ?? []
		const rule = current.find((candidate) => candidate.kind === kind)
		if (!rule) return failure(400, 'invalid_request', { fields: [] })
		const changed = { ...rule, mode, ...(maximum && { maximum }) }
		rules.set(
			id,
			current.map((other) => (other === rule ? changed : other)),
		)
		return Response.json(changed)
	}

	return async (input, init) => {
		init?.signal?.throwIfAborted()
		const method = init?.method ?? 'GET'
		const body = JSON.parse(String(init?.body ?? '{}')) as Body
		const [root, id = '', collection, child] = new URL(String(input)).pathname
			.split('/')
			.slice(3)
			.map(decodeURIComponent)

		if (root === 'quotas') return Response.json({ items: quotas })
		if (root === 'organization-quotas')
			return Response.json({ items: organizations.map(organizationBody) })
		if (root === 'organizations' && collection === 'quota') {
			if (method === 'PUT') return setOrganizationQuota(id, body)
			const found = organizations.find(
				({ organization }) => organization.id === id,
			)
			return found
				? Response.json(organizationBody(found))
				: failure(404, 'not_found')
		}
		const quota = quotas.find(({ team }) => team.id === id)
		if (root !== 'teams' || !quota) return failure(404, 'not_found')
		if (collection === 'rules')
			return child
				? setRule(id, child, body)
				: Response.json({ items: rules.get(id) ?? [] })
		return method === 'PUT' ? setTeamQuota(id, body) : Response.json(quota)
	}
}

function failure(status: number, code: string, details: object = {}): Response {
	return Response.json({ code, message: code, status, details }, { status })
}
