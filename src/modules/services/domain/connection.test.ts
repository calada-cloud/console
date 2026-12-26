import { describe, expect, it } from 'vitest'
import { serviceName } from '#/shared/domain/identifiers'
import { noResources } from '#/shared/domain/resources'
import type { AccessRole, Grant } from './access'
import { wayInto } from './connection'
import type { ServiceDetails } from './service-details'

const connection = {
	host: 'boutique-db.boutique.db.example.org',
	port: 5432,
	database: 'app',
	issuer: 'https://id.example.org/realms/calada',
	clientId: 'psql',
}

const granted = (
	role: AccessRole,
	kind: Grant['beneficiary']['kind'] = 'member',
): Grant => ({ beneficiary: { kind, id: 'lea', name: 'Léa Martin' }, role })

const database: ServiceDetails = {
	service: {
		kind: 'db',
		name: serviceName('boutique-db'),
		resources: noResources,
		usage: { storage: 0 },
		conditions: [],
	},
	createdBy: 'Léa Martin',
	version: '18',
	access: [granted('read')],
	accessState: 'confirmed',
	connection,
	backups: [],
	retainDays: 7,
}

const { connection: _, ...withoutAddress } = database

describe('the way into a database', () => {
	it.each([
		['read', 'read'],
		['write', 'write'],
		['admin', 'app'],
	] as const)('opens it with the role of the access %s', (role, user) => {
		expect(wayInto({ ...database, access: [granted(role)] }, 'lea')).toEqual({
			command: `psql 'host=boutique-db.boutique.db.example.org port=5432 dbname=app user=${user} sslmode=verify-full sslrootcert=system oauth_issuer=https://id.example.org/realms/calada oauth_client_id=psql'`,
		})
	})

	it('quotes what libpq and the shell would read otherwise', () => {
		const clientId = "l'app $(id) \\ `id`"

		expect(
			wayInto({ ...database, connection: { ...connection, clientId } }, 'lea'),
		).toEqual({
			command: expect.stringContaining(
				String.raw`oauth_client_id='\''l\'\''app $(id) \\ ${'`id`'}'\'''`,
			),
		})
	})

	it.each([
		['old-version', { ...withoutAddress, version: '17', access: [] }],
		['no-access', { ...database, access: [] }],
		['no-access', { ...withoutAddress, access: [] }],
		['no-access', { ...database, access: [granted('read', 'application')] }],
		['access-not-in-force', { ...database, accessState: 'inactive' }],
		['access-not-in-force', { ...database, accessState: 'unconfirmed' }],
		['no-address', withoutAddress],
	] as const)('is closed: %s', (obstacle, details) => {
		expect(wayInto(details, 'lea')).toEqual({ obstacle })
	})

	it('is closed to somebody else', () => {
		expect(wayInto(database, 'paul')).toEqual({ obstacle: 'no-access' })
	})
})
