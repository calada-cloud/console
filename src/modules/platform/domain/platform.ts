import { type Resources, sumResources } from '#/shared/domain/resources'

export interface Machine {
	readonly name: string
	readonly online: boolean
	readonly capacity: Resources
	readonly used: Resources
}

export interface MemorySample {
	readonly at: Date
	readonly used: number
}

export interface Platform {
	readonly machines: readonly Machine[]
	/** One sample a day, oldest first. */
	readonly memoryHistory: readonly MemorySample[]
}

export interface MemoryTrend {
	readonly first: MemorySample
	readonly last: MemorySample
	readonly change: number
	readonly days: number
}

/** A machine that is offline offers nothing. */
export function capacityOf(machines: readonly Machine[]): Resources {
	return sumResources(
		machines.filter(({ online }) => online).map(({ capacity }) => capacity),
	)
}

const day = 24 * 60 * 60_000

/** Two samples at least are needed to see a trend. */
export function trendOf(
	history: readonly MemorySample[],
): MemoryTrend | undefined {
	const first = history[0]
	const last = history.at(-1)
	if (!first || !last || first === last) return undefined
	return {
		first,
		last,
		change: last.used - first.used,
		days: Math.round((last.at.getTime() - first.at.getTime()) / day),
	}
}
