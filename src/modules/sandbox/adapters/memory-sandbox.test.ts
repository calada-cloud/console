import { beforeEach, describe, expect, it } from 'vitest'
import { Unavailable } from '#/shared/domain/errors'
import { createMemorySandbox } from './memory-sandbox'

const accounts = [
	{ id: 'samira', name: 'Samira', title: 'Équipe infra' },
	{ id: 'lea', name: 'Léa', title: 'Développeuse' },
] as const

const createSandbox = () =>
	createMemorySandbox({
		accounts,
		storage: sessionStorage,
		delays: { normal: 0, slow: 0, failing: 0 },
	})

describe('memory sandbox', () => {
	beforeEach(() => sessionStorage.clear())

	it('starts with the first account and a normal network', () => {
		expect(createSandbox().read()).toEqual({
			accounts,
			accountId: 'samira',
			network: 'normal',
		})
	})

	it('remembers its settings after a reload', () => {
		const sandbox = createSandbox()
		sandbox.signInAs('lea')
		sandbox.setNetwork('slow')

		expect(createSandbox().read()).toMatchObject({
			accountId: 'lea',
			network: 'slow',
		})
	})

	it('fails each operation once, then recovers', async () => {
		const sandbox = createSandbox()
		sandbox.setNetwork('failing')

		await expect(sandbox.respond('a', () => 1)).rejects.toThrow(Unavailable)
		await expect(sandbox.respond('b', () => 2)).rejects.toThrow(Unavailable)
		await expect(sandbox.respond('a', () => 1)).resolves.toBe(1)
	})

	it('stops waiting when the request is aborted', async () => {
		const controller = new AbortController()
		const response = createSandbox().respond('a', () => 1, controller.signal)
		controller.abort()

		await expect(response).rejects.toThrow('aborted')
	})
})
