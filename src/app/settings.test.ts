import { describe, expect, it, vi } from 'vitest'
import { developmentSettings, loadSettings } from './settings'

const settings = {
	apiUrl: 'https://api.example.org',
	issuer: 'https://id.example.org/realms/calada',
	clientId: 'calada-console',
}

const answering = (response: Response) =>
	vi.fn<typeof fetch>().mockResolvedValue(response)

describe('the settings of an installation', () => {
	it('come from the server, and not from a cache', async () => {
		const send = answering(Response.json(settings))

		expect(await loadSettings(send)).toEqual(settings)
		expect(send).toHaveBeenCalledWith('/settings.json', { cache: 'no-store' })
	})

	it.each([
		['are missing', new Response(null, { status: 404 })],
		['are the page itself', new Response('<!doctype html>')],
		['have no API', Response.json({ ...settings, apiUrl: '' })],
		['have no issuer', Response.json({ ...settings, issuer: undefined })],
	])('are an error when they %s', async (_, response) => {
		await expect(loadSettings(answering(response))).rejects.toThrow()
	})
})

describe('the settings of pnpm dev', () => {
	it('stay on the sample accounts without an API', () => {
		expect(developmentSettings({})).toBeUndefined()
	})

	it('need an issuer with an API', () => {
		expect(() =>
			developmentSettings({ VITE_API_URL: settings.apiUrl }),
		).toThrow('VITE_AUTH_ISSUER')
	})

	it('have a client by default', () => {
		expect(
			developmentSettings({
				VITE_API_URL: settings.apiUrl,
				VITE_AUTH_ISSUER: settings.issuer,
			}),
		).toEqual(settings)
	})
})
