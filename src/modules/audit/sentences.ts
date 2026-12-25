import type { AuditEntry } from './domain/audit-entry'
import { texts } from './texts'

export interface Sentence {
	readonly subject: string
	readonly rest: string
}

export function sentenceOf(entry: AuditEntry): Sentence {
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
		case 'access.refused':
			return {
				subject: entry.actor,
				rest: texts.accessRefused(entry.role, entry.service),
			}
		case 'limit.exceeded':
			return {
				subject: entry.actor,
				rest: texts.maximumExceeded(entry.serviceKind, entry.maximum),
			}
		case 'member.add':
			return {
				subject: entry.member,
				rest: texts.memberAdded(entry.team),
			}
		case 'team.create':
		case 'quota.update':
		case 'rules.update':
			return {
				subject: entry.actor,
				rest: texts.teamChanged(entry.action, entry.team),
			}
		default:
			return {
				subject: entry.actor,
				rest: texts.serviceChanged(entry.action, entry.service),
			}
	}
}
