export const networkModes = ['normal', 'slow', 'failing'] as const

export type NetworkMode = (typeof networkModes)[number]

export interface SampleAccount {
	readonly id: string
	readonly name: string
	readonly title: string
}

export interface SandboxState {
	readonly accounts: readonly SampleAccount[]
	readonly accountId: string
	readonly network: NetworkMode
}

export interface SandboxPort {
	read(): SandboxState
	signInAs(accountId: string): void
	setNetwork(mode: NetworkMode): void
}
