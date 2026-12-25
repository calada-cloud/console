import type { SandboxPort } from '#/modules/sandbox/domain/sandbox.port'
import type { SessionPort } from '#/modules/session/domain/session.port'

export interface Ports {
	readonly session: SessionPort
	readonly sandbox?: SandboxPort
}
