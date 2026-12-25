export interface FakeAccount {
	readonly session: unknown
	readonly projects: readonly unknown[]
	readonly organizations: readonly unknown[]
}

const produitWeb = { id: 'produit-web', name: 'Produit web' }
const exemple = { id: 'exemple', name: 'Exemple' }
const exempleLabo = { id: 'exemple-labo', name: 'Exemple Labo' }

export const developerAccount = {
	session: {
		person: { id: '7b0c5f2e-1d0a-4c7e-9a53-0a1f4a1e2b3c', name: 'Léa Martin' },
		infra: false,
	},
	projects: [
		{
			id: 'boutique',
			name: 'Boutique',
			team: produitWeb,
			organization: exemple,
			role: 'developer',
		},
	],
	organizations: [{ ...exemple, role: 'member' }],
} as const satisfies FakeAccount

export const infraAccount = {
	session: {
		person: {
			id: '1e9d8c7b-6a5f-4e3d-8c2b-1a0f9e8d7c6b',
			name: 'Samira Benali',
		},
		infra: true,
	},
	projects: [
		{
			id: 'boutique',
			name: 'Boutique',
			team: produitWeb,
			organization: exemple,
			role: null,
		},
		{
			id: 'essais',
			name: 'Essais',
			team: { id: 'labo', name: 'Labo' },
			organization: exempleLabo,
			role: null,
		},
	],
	organizations: [
		{ ...exemple, role: 'owner' },
		{ ...exempleLabo, role: null },
	],
} as const satisfies FakeAccount

export function createFakeApi(
	baseUrl: string,
	account: FakeAccount,
): typeof fetch {
	const bodies = new Map<string, unknown>([
		[`${baseUrl}/api/v1/session`, account.session],
		[`${baseUrl}/api/v1/projects`, { items: account.projects }],
		[`${baseUrl}/api/v1/organizations`, { items: account.organizations }],
	])
	return async (input, init) => {
		init?.signal?.throwIfAborted()
		const body = bodies.get(String(input))
		return body === undefined
			? Response.json(
					{ code: 'not_found', message: 'Not found', status: 404 },
					{ status: 404 },
				)
			: Response.json(body)
	}
}
