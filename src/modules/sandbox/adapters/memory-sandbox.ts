import { Unavailable } from '#/shared/domain/errors'
import {
	type NetworkMode,
	networkModes,
	type SampleAccount,
	type SandboxPort,
} from '../domain/sandbox.port'

export interface MemorySandbox extends SandboxPort {
	respond<T>(
		operation: string,
		answer: () => T,
		signal?: AbortSignal,
	): Promise<T>
}

export function signedInName({ read }: Pick<MemorySandbox, 'read'>): string {
	const { accounts, accountId } = read()
	const account = accounts.find(({ id }) => id === accountId)
	if (!account) throw new Error(`Unknown sample account: ${accountId}`)
	return account.name
}

interface Options {
	readonly accounts: readonly [SampleAccount, ...SampleAccount[]]
	readonly storage: Pick<Storage, 'getItem' | 'setItem'>
	readonly delays?: Readonly<Record<NetworkMode, number>>
}

const accountKey = 'calada.sandbox.account'
const networkKey = 'calada.sandbox.network'

const defaultDelays = { normal: 250, slow: 3000, failing: 250 }

export function createMemorySandbox({
	accounts,
	storage,
	delays = defaultDelays,
}: Options): MemorySandbox {
	const failedOperations = new Set<string>()

	const network = () =>
		networkModes.find((mode) => mode === storage.getItem(networkKey)) ??
		'normal'

	const accountId = () =>
		accounts.find((account) => account.id === storage.getItem(accountKey))
			?.id ?? accounts[0].id

	const failsNow = (operation: string) => {
		if (network() !== 'failing' || failedOperations.has(operation)) return false
		failedOperations.add(operation)
		return true
	}

	return {
		read: () => ({ accounts, accountId: accountId(), network: network() }),
		signInAs: (id) => storage.setItem(accountKey, id),
		setNetwork: (mode) => {
			failedOperations.clear()
			storage.setItem(networkKey, mode)
		},
		respond: async (operation, answer, signal) => {
			await wait(delays[network()], signal)
			if (failsNow(operation)) throw new Unavailable()
			return answer()
		},
	}
}

function wait(milliseconds: number, signal?: AbortSignal): Promise<void> {
	return new Promise((resolve, reject) => {
		if (signal?.aborted) {
			reject(signal.reason)
			return
		}
		const abort = () => {
			clearTimeout(timer)
			reject(signal?.reason)
		}
		const timer = setTimeout(() => {
			signal?.removeEventListener('abort', abort)
			resolve()
		}, milliseconds)
		signal?.addEventListener('abort', abort, { once: true })
	})
}
