import type { ServiceKind } from '#/modules/services/domain/service-kind'
import {
	noResources,
	type ResourceKind,
	type Resources,
} from '#/shared/domain/resources'

export interface Maximum {
	readonly resource: ResourceKind
	readonly amount: number
}

export type ServiceRuleMode = 'free' | 'limited'

export type Rule =
	| {
			readonly subject: ServiceKind
			readonly mode: ServiceRuleMode
			/** Applies to one service, in the limited mode only. */
			readonly maximum: Maximum
	  }
	| { readonly subject: 'gpu'; readonly mode: 'on-request' }

export type ServiceRule = Extract<Rule, { readonly subject: ServiceKind }>

export type Decision =
	| { readonly outcome: 'allowed' | 'on-request' }
	| { readonly outcome: 'over-maximum'; readonly maximum: Maximum }

export class LimitExceeded extends Error {
	readonly kind = 'limit-exceeded'
}

/** What a team may do alone. A service may always keep or lower what it takes today. */
export function decide(
	rules: readonly Rule[],
	subject: Rule['subject'],
	resources: Resources,
	current: Resources = noResources,
): Decision {
	const rule = rules.find((candidate) => candidate.subject === subject)
	if (!rule || rule.mode === 'on-request') return { outcome: 'on-request' }

	const { mode, maximum } = rule
	const requested = resources[maximum.resource]
	return mode === 'limited' &&
		requested > maximum.amount &&
		requested > current[maximum.resource]
		? { outcome: 'over-maximum', maximum }
		: { outcome: 'allowed' }
}

export function limitedCount(rules: readonly Rule[]): number {
	return rules.filter(({ mode }) => mode === 'limited').length
}
