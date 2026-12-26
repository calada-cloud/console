import type { AccessRole } from './access'
import type { ServiceDetails } from './service-details'

export interface Connection {
	readonly host: string
	readonly port: number
	readonly database: string
	readonly issuer: string
	readonly clientId: string
}

export type Obstacle =
	'old-version' | 'no-access' | 'access-not-in-force' | 'no-address'

export type WayIn =
	{ readonly command: string } | { readonly obstacle: Obstacle }

const firstVersionWithSignIn = 18

const postgresRoles = {
	read: 'read',
	write: 'write',
	admin: 'app',
} as const satisfies Record<AccessRole, string>

/** An address only comes with an access in force: what the person can change is said first. */
export function wayInto(
	{ version, access, accessState, connection }: ServiceDetails,
	person: string,
): WayIn {
	const grant = access.find(
		({ beneficiary: { kind, id } }) => kind === 'member' && id === person,
	)
	if (Number.parseInt(version ?? '', 10) < firstVersionWithSignIn)
		return { obstacle: 'old-version' }
	if (!grant) return { obstacle: 'no-access' }
	if (accessState !== 'confirmed') return { obstacle: 'access-not-in-force' }
	if (!connection) return { obstacle: 'no-address' }
	return { command: psqlCommand(connection, grant.role) }
}

function psqlCommand(
	{ host, port, database, issuer, clientId }: Connection,
	role: AccessRole,
): string {
	const parameters = Object.entries({
		host,
		port: `${port}`,
		dbname: database,
		user: postgresRoles[role],
		sslmode: 'verify-full',
		sslrootcert: 'system',
		oauth_issuer: issuer,
		oauth_client_id: clientId,
	}).map(([name, value]) => `${name}=${quotedForLibpq(value)}`)
	return `psql ${quotedForShell(parameters.join(' '))}`
}

function quotedForLibpq(value: string): string {
	return /^[\w.:/-]+$/.test(value)
		? value
		: `'${value.replace(/[\\']/g, '\\$&')}'`
}

function quotedForShell(text: string): string {
	return `'${text.replaceAll("'", "'\\''")}'`
}
