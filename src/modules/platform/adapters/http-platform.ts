import * as v from 'valibot'
import type { HttpClient } from '#/shared/adapters/http-client'
import { parseBytes, parseResources } from '#/shared/domain/resources'
import type { PlatformPort } from '../domain/platform.port'

const momentSchema = v.pipe(
	v.string(),
	v.regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/),
	v.transform((moment) => new Date(moment)),
)

const cpuSchema = v.pipe(v.string(), v.regex(/^(\d+m|\d+(\.\d{1,3})?)$/))

const bytesSchema = v.pipe(v.string(), v.regex(/^(0|[1-9]\d*(Mi|Gi|Ti))$/))

const resourcesSchema = v.pipe(
	v.object({ cpu: cpuSchema, memory: bytesSchema, storage: bytesSchema }),
	v.transform(parseResources),
)

const platformSchema = v.object({
	machines: v.array(
		v.object({
			name: v.string(),
			online: v.boolean(),
			capacity: resourcesSchema,
			used: resourcesSchema,
		}),
	),
	memoryHistory: v.array(
		v.object({
			at: momentSchema,
			used: v.pipe(bytesSchema, v.transform(parseBytes)),
		}),
	),
})

export function createHttpPlatform({
	http,
}: {
	http: HttpClient
}): PlatformPort {
	return {
		get: (signal) =>
			http.request({
				path: '/platform',
				schema: platformSchema,
				...(signal && { signal }),
			}),
	}
}
