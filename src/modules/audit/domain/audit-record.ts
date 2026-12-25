import type { OrganizationRole } from '#/modules/organizations/domain/organization'
import type { MemberRole } from '#/modules/teams/domain/team'
import { formatQuantity } from '#/shared/domain/resources'
import {
	type Actor,
	type AuditEntry,
	resourceOf,
	severityOf,
} from './audit-entry'
import { severityWords } from './audit-query'

const actorKinds = {
	person: 'personne',
	application: 'application',
	platform: 'systeme',
} as const satisfies Record<Actor['kind'], string>

const outcomes = {
	allowed: 'autorise',
	refused: 'refuse',
	failed: 'echec',
} as const satisfies Record<AuditEntry['outcome'], string>

const origins = {
	console: 'console',
	command: 'cli',
	application: 'application',
	platform: 'interne',
} as const satisfies Record<AuditEntry['origin']['via'], string>

const roles = {
	read: 'lecture',
	write: 'ecriture',
	admin: 'administration',
} as const

const organizationRoles = {
	owner: 'responsable',
	member: 'membre',
} as const satisfies Record<OrganizationRole, string>

const teamRoles = {
	owner: 'responsable',
	developer: 'developpement',
	viewer: 'lecture',
} as const satisfies Record<MemberRole, string>

/** An entry as it leaves the console, with the words of the query. */
export function recordOf(entry: AuditEntry) {
	const details = detailsOf(entry)
	return {
		id: entry.id,
		date: entry.at.toISOString(),
		gravite: severityWords[severityOf(entry)],
		acteur: { nom: entry.actor.name, type: actorKinds[entry.actor.kind] },
		action: entry.action,
		ressource: resourceOf(entry),
		organisation: entry.organization.name,
		...(entry.team && { equipe: entry.team }),
		resultat: outcomes[entry.outcome],
		origine: { ip: entry.origin.address, via: origins[entry.origin.via] },
		...(details && { details }),
	}
}

export function writeRecord(entry: AuditEntry): string {
	return JSON.stringify(recordOf(entry), null, 2)
}

function detailsOf(entry: AuditEntry) {
	if (entry.outcome === 'refused')
		return entry.reason === 'access'
			? { motif: 'acces_manquant', droit_requis: roles[entry.role] }
			: {
					motif: 'limite_depassee',
					limite: formatQuantity(entry.maximum.resource, entry.maximum.amount),
				}
	switch (entry.action) {
		case 'access.grant':
			return { beneficiaire: entry.beneficiary, droit: roles[entry.role] }
		case 'access.revoke':
			return { beneficiaire: entry.beneficiary }
		case 'member.add':
		case 'member.leave':
			return { membre: entry.member }
		case 'member.role':
			return { membre: entry.member, role: teamRoles[entry.role] }
		case 'organization.member':
		case 'organization.role':
			return { membre: entry.member, role: organizationRoles[entry.role] }
		case 'organization.rename':
			return { ancien_nom: entry.previousName }
		case 'organization.leave':
			return { membre: entry.member, equipes: entry.teams }
		default:
			return undefined
	}
}
