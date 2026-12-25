import type { AuditEntry } from './domain/audit-entry'
import { texts } from './texts'

export interface Sentence {
	readonly subject: string
	readonly rest: string
}

export function sentenceOf(entry: AuditEntry): Sentence {
	const subject = entry.actor.name
	if (entry.outcome === 'refused')
		return {
			subject,
			rest:
				entry.reason === 'access'
					? texts.accessRefused(entry.role, entry.service)
					: texts.maximumExceeded(entry.serviceKind, entry.maximum),
		}
	if (entry.outcome === 'failed')
		return { subject, rest: texts.deployFailed(entry.service) }

	switch (entry.action) {
		case 'access.grant':
			return {
				subject: entry.beneficiary,
				rest: texts.accessGranted(entry.role, entry.service),
			}
		case 'access.revoke':
			return {
				subject: entry.beneficiary,
				rest: texts.accessRevoked(entry.service),
			}
		case 'member.add':
			return { subject: entry.member, rest: texts.memberAdded(entry.team) }
		case 'member.leave':
			return { subject: entry.member, rest: texts.memberLeft(entry.team) }
		case 'member.role':
			return {
				subject: entry.member,
				rest: texts.memberRole(entry.role, entry.team),
			}
		case 'team.create':
		case 'team.delete':
		case 'quota.update':
		case 'rules.update':
			return { subject, rest: texts.teamChanged(entry.action, entry.team) }
		case 'organization.create':
		case 'organization.quota':
		case 'organization.delete':
			return {
				subject,
				rest: texts.organizationChanged(entry.action, entry.organization.name),
			}
		case 'organization.rename':
			return {
				subject,
				rest: texts.organizationRenamed(
					entry.previousName,
					entry.organization.name,
				),
			}
		case 'organization.leave':
			return {
				subject: entry.member,
				rest: texts.organizationLeft(entry.organization.name),
			}
		case 'organization.member':
			return {
				subject: entry.member,
				rest: texts.organizationJoined(entry.role, entry.organization.name),
			}
		case 'organization.role':
			return {
				subject: entry.member,
				rest: texts.organizationRole(entry.role, entry.organization.name),
			}
		default:
			return {
				subject,
				rest: texts.serviceChanged(entry.action, entry.service),
			}
	}
}

/** What happened, next to columns that already say who and to what. */
export function summaryOf(entry: AuditEntry): string {
	const { summaries } = texts.journal
	if (entry.outcome === 'refused')
		return entry.reason === 'access'
			? summaries.accessRefused(entry.role)
			: summaries.maximumExceeded(entry.action, entry.maximum)
	if (entry.outcome === 'failed') return summaries.deployFailed

	switch (entry.action) {
		case 'access.grant':
			return summaries.accessGranted(entry.role, entry.beneficiary)
		case 'access.revoke':
			return summaries.accessRevoked(entry.beneficiary)
		case 'member.add':
		case 'organization.member':
			return summaries.memberAdded(entry.member)
		case 'member.role':
			return summaries.teamRole(entry.role, entry.member)
		case 'organization.role':
			return summaries.roleChanged(entry.role, entry.member)
		case 'organization.rename':
			return summaries.renamed(entry.previousName, entry.organization.name)
		case 'member.leave':
		case 'organization.leave':
			return summaries.memberLeft(entry.member)
		default:
			return summaries.done[entry.action]
	}
}
