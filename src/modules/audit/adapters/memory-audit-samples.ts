import type { Organization } from '#/modules/organizations/domain/organization'
import {
	organizationId,
	type ProjectId,
	projectId,
	serviceName,
} from '#/shared/domain/identifiers'
import { parseBytes } from '#/shared/domain/resources'
import type { Actor, AuditEntry, AuditEvent } from '../domain/audit-entry'

export interface StoredEntry {
	readonly entry: AuditEntry
	/** Missing when the entry is about a team or an organization. */
	readonly project?: ProjectId
}

interface Scope {
	readonly project?: ProjectId
	readonly team?: string
	readonly organization: Organization
}

type SampleActor = Required<Actor>

interface Sample {
	readonly actor: SampleActor
	readonly scope: Scope
	readonly event: AuditEvent
}

const person = (name: string): SampleActor => ({ name, kind: 'person' })
const application = (name: string): SampleActor => ({
	name,
	kind: 'application',
})
const platform: SampleActor = { name: 'Plateforme', kind: 'platform' }

const exemple: Organization = {
	id: organizationId('exemple'),
	name: 'Exemple',
}
const exempleLabo: Organization = {
	id: organizationId('exemple-labo'),
	name: 'Exemple Labo',
}

const scope = (organization: Organization, team: string, project: string) => ({
	organization,
	team,
	project: projectId(project),
})
const boutique = scope(exemple, 'Produit web', 'boutique')
const ventes = scope(exemple, 'Données', 'ventes')
const entrepot = scope(exemple, 'Données', 'entrepot')
const intranet = scope(exemple, 'Interne', 'intranet')
const corpus = scope(exempleLabo, 'Recherche', 'corpus')

const minute = 60_000
const hour = 60 * minute
const day = 24 * hour

/** What people changed and what went wrong. The other samples agree with it. */
function administration(
	now: Date,
): readonly (Sample & { readonly at: Date })[] {
	const ago = (time: number) => new Date(now.getTime() - time)
	const daysAgo = (days: number, hours: number, minutes: number) =>
		new Date(
			now.getFullYear(),
			now.getMonth(),
			now.getDate() - days,
			hours,
			minutes,
		)

	return [
		{
			at: ago(2 * minute),
			actor: person('Marc Lefort'),
			scope: ventes,
			event: {
				action: 'db.create',
				outcome: 'allowed',
				service: serviceName('previsions-db'),
			},
		},
		{
			at: ago(12 * minute),
			actor: person('Léa Martin'),
			scope: boutique,
			event: {
				action: 'app.deploy',
				outcome: 'allowed',
				service: serviceName('boutique-web'),
			},
		},
		{
			at: ago(167 * minute),
			actor: application('export-ventes'),
			scope: boutique,
			event: {
				action: 'db.write',
				outcome: 'refused',
				reason: 'access',
				service: serviceName('boutique-db'),
				role: 'write',
			},
		},
		{
			at: ago(270 * minute),
			actor: person('Tom Nguyen'),
			scope: boutique,
			event: {
				action: 'db.create',
				outcome: 'refused',
				reason: 'maximum',
				service: serviceName('stats-db'),
				serviceKind: 'db',
				maximum: { resource: 'memory', amount: parseBytes('16Gi') },
			},
		},
		{
			at: ago(373 * minute),
			actor: person('Léa Martin'),
			scope: boutique,
			event: {
				action: 'app.deploy',
				outcome: 'failed',
				service: serviceName('boutique-api'),
			},
		},
		{
			at: ago(431 * minute),
			actor: person('Sarah Cohen'),
			scope: intranet,
			event: {
				action: 'app.restart',
				outcome: 'allowed',
				service: serviceName('intranet-web'),
			},
		},
		{
			at: daysAgo(1, 17, 42),
			actor: person('Karim Haddad'),
			scope: boutique,
			event: {
				action: 'access.grant',
				outcome: 'allowed',
				service: serviceName('boutique-db'),
				beneficiary: 'boutique-api',
				role: 'write',
			},
		},
		{
			at: daysAgo(2, 9, 30),
			actor: person('Marc Lefort'),
			scope: ventes,
			event: {
				action: 'app.create',
				outcome: 'allowed',
				service: serviceName('export-ventes'),
			},
		},
		{
			at: daysAgo(3, 10, 5),
			actor: person('Karim Haddad'),
			scope: boutique,
			event: {
				action: 'storage.create',
				outcome: 'allowed',
				service: serviceName('photos-produits'),
			},
		},
		{
			at: daysAgo(6, 11, 20),
			actor: person('Samira Benali'),
			scope: { organization: exemple },
			event: { action: 'organization_quota.update', outcome: 'allowed' },
		},
		{
			at: daysAgo(6, 11, 32),
			actor: person('Karim Haddad'),
			scope: { organization: exemple },
			event: { action: 'quota.update', outcome: 'allowed', team: 'Données' },
		},
		{
			at: daysAgo(20, 15, 10),
			actor: person('Samira Benali'),
			scope: { organization: exempleLabo },
			event: { action: 'team.create', outcome: 'allowed', team: 'Recherche' },
		},
	]
}

const applicationTraffic: readonly Sample[] = [
	usage(application('boutique-api'), boutique, 'db.connect', 'boutique-db'),
	usage(application('envoi-mails'), boutique, 'db.connect', 'boutique-db'),
	usage(
		application('boutique-web'),
		boutique,
		'storage.read',
		'photos-produits',
	),
	usage(application('export-ventes'), ventes, 'db.connect', 'ventes-db'),
	usage(application('export-ventes'), ventes, 'storage.write', 'rapports'),
]

const personTraffic: readonly Sample[] = [
	usage(person('Tom Nguyen'), boutique, 'db.connect', 'catalogue-db'),
	usage(person('Marc Lefort'), ventes, 'db.connect', 'ventes-db'),
	usage(person('Julie Caron'), corpus, 'storage.write', 'corpus'),
	usage(person('Hugo Blanc'), intranet, 'db.connect', 'paie-db'),
]

const refusedTraffic: readonly Sample[] = [
	{
		actor: application('envoi-mails'),
		scope: boutique,
		event: {
			action: 'db.write',
			outcome: 'refused',
			reason: 'access',
			service: serviceName('catalogue-db'),
			role: 'write',
		},
	},
]

function usage(
	actor: SampleActor,
	scope: Scope,
	action: 'db.connect' | 'storage.read' | 'storage.write',
	service: string,
): Sample {
	return {
		actor,
		scope,
		event: { action, outcome: 'allowed', service: serviceName(service) },
	}
}

/** The same numbers at each start, so that a screen can be compared with itself. */
type Draw = () => number

function createDraw(): Draw {
	let seed = 7
	return () => {
		seed = (seed * 16_807) % 2_147_483_647
		return seed / 2_147_483_647
	}
}

function pick(samples: readonly Sample[], draw: Draw): readonly Sample[] {
	const index = Math.floor(draw() * samples.length)
	return samples.slice(index, index + 1)
}

function stored(
	{ actor, scope: { project, ...scope }, event }: Sample,
	at: Date,
	draw: Draw,
): StoredEntry {
	const isPerson = actor.kind === 'person'
	const host = `${Math.floor(draw() * 30)}.${2 + Math.floor(draw() * 250)}`
	const entry: AuditEntry = {
		id: `evt_${Math.floor(draw() * 2e9)
			.toString(36)
			.padStart(6, '0')}`,
		at,
		actor,
		...scope,
		origin: {
			address: `10.${isPerson ? 8 : 42}.${host}`,
			via: isPerson ? (draw() > 0.4 ? 'console' : 'command') : actor.kind,
		},
		...event,
	}
	return { entry, ...(project && { project }) }
}

const backedUp: readonly Sample[] = [
	{ scope: boutique, service: 'boutique-db' },
	{ scope: boutique, service: 'catalogue-db' },
	{ scope: entrepot, service: 'entrepot-db' },
	{ scope: intranet, service: 'paie-db' },
].map(({ scope, service }) => ({
	actor: platform,
	scope,
	event: {
		action: 'system.backup',
		outcome: 'allowed',
		service: serviceName(service),
	},
}))

function lastNights(now: Date): readonly Date[] {
	return Array.from({ length: 8 }, (_, nights) => {
		const night = new Date(now)
		night.setUTCDate(night.getUTCDate() - nights)
		night.setUTCHours(3, 0, 4, 0)
		return night
	}).filter((night) => night <= now)
}

const trafficSize = 620

/** Applications work all the time, people during the day. */
function traffic(now: Date, draw: Draw): readonly StoredEntry[] {
	return Array.from(
		{ length: trafficSize },
		() => new Date(now.getTime() - Math.floor(draw() * 7 * day)),
	).flatMap((at) => {
		const working =
			at.getHours() >= 8 && at.getHours() < 19 && at.getDay() % 6 !== 0
		if (working && draw() < 0.45)
			return pick(personTraffic, draw).map((sample) => stored(sample, at, draw))
		if (!working && draw() > 0.55) return []
		// The refusals of the last day are the ones the overview talks about.
		const refused = draw() < 0.03 && now.getTime() - at.getTime() > day
		return pick(refused ? refusedTraffic : applicationTraffic, draw).map(
			(sample) => stored(sample, at, draw),
		)
	})
}

export interface MemoryAuditSamples {
	/** Newest first. */
	readonly entries: readonly StoredEntry[]
	/** What the applications do while someone watches. */
	arrive(): readonly StoredEntry[]
}

export function createAuditSamples(now: Date): MemoryAuditSamples {
	const draw = createDraw()
	return {
		entries: [
			...administration(now).map(({ at, ...sample }) =>
				stored(sample, at, draw),
			),
			...lastNights(now).flatMap((night) =>
				backedUp.map((sample, index) =>
					stored(sample, new Date(night.getTime() + index * minute), draw),
				),
			),
			...traffic(now, draw),
		].toSorted((a, b) => b.entry.at.getTime() - a.entry.at.getTime()),
		arrive: () =>
			pick(applicationTraffic, draw).map((sample) =>
				stored(sample, new Date(), draw),
			),
	}
}
