import type { ServiceName } from '#/shared/domain/identifiers'

export interface RestoreCopy {
	readonly name: ServiceName
	readonly backupAt: Date
}

const suffix = '-copie'
const maximumLength = 63

export function suggestedCopyName(source: ServiceName): string {
	return `${source.slice(0, maximumLength - suffix.length)}${suffix}`
}
