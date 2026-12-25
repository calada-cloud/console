import { type Resources, resourceKinds } from '#/shared/domain/resources'

export class StorageShrink extends Error {
	readonly kind = 'storage-shrink'
}

/** A disk grows but never shrinks: a smaller size keeps the current disk. */
export function resizedTo(current: Resources, size: Resources): Resources {
	return { ...size, storage: Math.max(current.storage, size.storage) }
}

export function isSameSize(a: Resources, b: Resources): boolean {
	return resourceKinds.every((kind) => a[kind] === b[kind])
}
