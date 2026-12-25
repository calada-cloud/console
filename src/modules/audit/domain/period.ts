export const periods = ['1h', '6h', '24h', '7d'] as const

export type Period = (typeof periods)[number]

export const defaultPeriod: Period = '24h'

export function parsePeriod(value: unknown): Period | undefined {
	return periods.find((period) => period === value)
}

const hour = 60 * 60_000

const lengths = {
	'1h': hour,
	'6h': 6 * hour,
	'24h': 24 * hour,
	'7d': 7 * 24 * hour,
} as const satisfies Record<Period, number>

export interface TimeRange {
	readonly from: Date
	readonly to: Date
}

export function rangeOf(period: Period, now: Date): TimeRange {
	return { from: new Date(now.getTime() - lengths[period]), to: now }
}
