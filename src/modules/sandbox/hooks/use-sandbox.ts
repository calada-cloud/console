import { useQueryClient } from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import type { NetworkMode, SandboxPort } from '../domain/sandbox.port'

export function useSandbox(port: SandboxPort) {
	const queryClient = useQueryClient()
	const router = useRouter()
	const [state, setState] = useState(() => port.read())

	return {
		state,
		signInAs: async (accountId: string) => {
			port.signInAs(accountId)
			setState(port.read())
			await queryClient.resetQueries()
			await router.invalidate()
		},
		setNetwork: async (mode: NetworkMode) => {
			port.setNetwork(mode)
			setState(port.read())
			await queryClient.resetQueries()
		},
	}
}
