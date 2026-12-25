export const serviceKinds = ['db', 'storage', 'app'] as const

export type ServiceKind = (typeof serviceKinds)[number]

export function parseServiceKind(value: unknown): ServiceKind | undefined {
	return serviceKinds.find((kind) => kind === value)
}
