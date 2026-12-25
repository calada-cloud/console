import { LimitExceeded } from '#/modules/quotas/domain/rules'
import { Forbidden, NotFound } from '#/shared/domain/errors'
import { parseServiceName } from '#/shared/domain/identifiers'
import { QuotaExceeded } from './domain/create-service'
import { texts } from './texts'

export function nameProblem(name: string): string | undefined {
	if (name === '') return texts.errors.nameMissing
	return parseServiceName(name) ? undefined : texts.errors.nameInvalid
}

export function creationProblem(error: Error): string {
	return changeProblem(error, texts.errors.notCreated)
}

export function recoveryProblem(error: Error): string {
	return error instanceof NotFound
		? texts.recovery.gone
		: changeProblem(error, texts.recovery.unchanged)
}

export function changeProblem(error: Error, unchanged: string): string {
	if (error instanceof QuotaExceeded)
		return `${unchanged} ${texts.errors.quotaExceeded}`
	if (error instanceof LimitExceeded)
		return `${unchanged} ${texts.errors.maximumExceeded}`
	if (error instanceof Forbidden) return texts.errors.forbidden
	return `${unchanged} ${texts.errors.retry}`
}
