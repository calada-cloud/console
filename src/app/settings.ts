import * as v from 'valibot'

export interface Settings {
	readonly apiUrl: string
	readonly issuer: string
	readonly clientId: string
}

const settingsSchema = v.object({
	apiUrl: v.pipe(v.string(), v.url()),
	issuer: v.pipe(v.string(), v.url()),
	clientId: v.pipe(v.string(), v.nonEmpty()),
})

/** The image of the console writes them when it starts, so that one build serves every installation. */
export async function loadSettings(send: typeof fetch): Promise<Settings> {
	const response = await send('/settings.json', { cache: 'no-store' })
	if (!response.ok) throw new Error('The console has no /settings.json')
	return v.parse(settingsSchema, await response.json())
}

/** Without the address of an API, `pnpm dev` stays on the sample accounts. */
export function developmentSettings({
	VITE_API_URL: apiUrl,
	VITE_AUTH_ISSUER: issuer,
	VITE_AUTH_CLIENT_ID: clientId,
}: Pick<
	ImportMetaEnv,
	'VITE_API_URL' | 'VITE_AUTH_ISSUER' | 'VITE_AUTH_CLIENT_ID'
>): Settings | undefined {
	if (!apiUrl) return undefined
	if (!issuer)
		throw new Error('VITE_AUTH_ISSUER is required when VITE_API_URL is set')
	return { apiUrl, issuer, clientId: clientId || 'calada-console' }
}
