import type { MemorySandbox } from '#/modules/sandbox/adapters/memory-sandbox'
import type { MemoryServiceStore } from '#/modules/services/adapters/memory-service-store'
import {
	parseBytes,
	parseResources,
	type Resources,
	sumResources,
} from '#/shared/domain/resources'
import type { Machine } from '../domain/platform'
import type { PlatformPort } from '../domain/platform.port'

const capacity = parseResources({
	memory: '96Gi',
	cpu: '32',
	storage: '5000Gi',
})

export const sampleMachines: readonly Machine[] = [
	{
		name: 'lame-1',
		online: true,
		capacity,
		used: parseResources({ memory: '42Gi', cpu: '18', storage: '1700Gi' }),
	},
	{
		name: 'lame-2',
		online: true,
		capacity,
		used: parseResources({ memory: '38Gi', cpu: '15', storage: '1400Gi' }),
	},
	{
		name: 'lame-3',
		online: true,
		capacity,
		used: parseResources({ memory: '36Gi', cpu: '14', storage: '1200Gi' }),
	},
	{
		name: 'lame-4',
		online: true,
		capacity,
		used: parseResources({ memory: '28Gi', cpu: '11', storage: '900Gi' }),
	},
]

const pastMemory = [
	104, 106, 108, 107, 112, 118, 117, 116, 121, 126, 130, 129, 135, 140,
].map((gibibytes) => parseBytes(`${gibibytes}Gi`))

interface Options {
	readonly sandbox: Pick<MemorySandbox, 'respond'>
	readonly store: Pick<MemoryServiceStore, 'everywhere'>
}

export function createMemoryPlatform({
	sandbox,
	store,
}: Options): PlatformPort {
	const reserved = () =>
		sumResources(store.everywhere().map(({ service }) => service.resources))

	return {
		get: (signal) =>
			sandbox.respond(
				'platform.get',
				() => {
					const now = new Date()
					const total = reserved()
					return {
						machines: spread(total),
						memoryHistory: [...pastMemory, total.memory].map((used, index) => ({
							at: daysBefore(now, pastMemory.length - index),
							used,
						})),
					}
				},
				signal,
			),
	}
}

/** Shares what the services take between the machines, as in the samples. */
function spread(total: Resources): readonly Machine[] {
	const sampled = sumResources(sampleMachines.map(({ used }) => used))
	return sampleMachines.map((machine) => ({
		...machine,
		used: {
			memory: (machine.used.memory * total.memory) / sampled.memory,
			cpu: (machine.used.cpu * total.cpu) / sampled.cpu,
			storage: (machine.used.storage * total.storage) / sampled.storage,
		},
	}))
}

function daysBefore(now: Date, days: number): Date {
	const day = new Date(now)
	day.setDate(day.getDate() - days)
	return day
}
