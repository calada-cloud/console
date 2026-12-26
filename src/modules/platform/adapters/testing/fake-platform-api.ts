const capacity = { cpu: '32', memory: '96Gi', storage: '5000Gi' }

export const examplePlatform = {
	machines: [
		{
			name: 'lame-1',
			online: true,
			capacity,
			used: { cpu: '18', memory: '42Gi', storage: '1700Gi' },
		},
		{
			name: 'lame-2',
			online: false,
			capacity,
			used: { cpu: '0', memory: '0', storage: '0' },
		},
	],
	memoryHistory: [
		{ at: '2026-12-24T00:00:00Z', used: '40Gi' },
		{ at: '2026-12-25T00:00:00Z', used: '42Gi' },
	],
}

export function createFakePlatformApi(
	platform: unknown = examplePlatform,
): typeof fetch {
	return async (input, init) => {
		init?.signal?.throwIfAborted()
		return new URL(String(input)).pathname === '/api/v1/platform'
			? Response.json(platform)
			: Response.json(
					{ code: 'not_found', message: 'Not found', status: 404 },
					{ status: 404 },
				)
	}
}
