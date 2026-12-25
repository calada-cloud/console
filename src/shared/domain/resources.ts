export const resourceKinds = ['memory', 'cpu', 'storage'] as const

export type ResourceKind = (typeof resourceKinds)[number]

/** Memory and storage in Mi, cpu in millicores, so that sums stay exact. */
export type Resources = Readonly<Record<ResourceKind, number>>

const mebibytes = { Mi: 1, Gi: 1024, Ti: 1024 * 1024 }
const displayedUnit = { memory: 1024, cpu: 1000, storage: 1024 }

export function parseResources(quantities: {
	readonly memory: string
	readonly cpu: string
	readonly storage: string
}): Resources {
	return {
		memory: parseBytes(quantities.memory),
		cpu: parseCpu(quantities.cpu),
		storage: parseBytes(quantities.storage),
	}
}

export function parseBytes(quantity: string): number {
	const [, amount, unit] = /^(\d+)(Mi|Gi|Ti)$/.exec(quantity) ?? []
	switch (unit) {
		case 'Mi':
		case 'Gi':
		case 'Ti':
			return Number(amount) * mebibytes[unit]
		default:
			return quantity === '0' ? 0 : invalid(quantity)
	}
}

export function parseCpu(quantity: string): number {
	if (/^\d+m$/.test(quantity)) return Number(quantity.slice(0, -1))
	if (/^\d+(\.\d{1,3})?$/.test(quantity))
		return Math.round(Number(quantity) * 1000)
	return invalid(quantity)
}

export function addResources(a: Resources, b: Resources): Resources {
	return {
		memory: a.memory + b.memory,
		cpu: a.cpu + b.cpu,
		storage: a.storage + b.storage,
	}
}

export function subtractResources(a: Resources, b: Resources): Resources {
	return {
		memory: a.memory - b.memory,
		cpu: a.cpu - b.cpu,
		storage: a.storage - b.storage,
	}
}

export function sumResources(all: readonly Resources[]): Resources {
	return all.reduce(addResources, noResources)
}

export const noResources: Resources = { memory: 0, cpu: 0, storage: 0 }

export function formatAmount(kind: ResourceKind, amount: number): string {
	return numberFormat.format(rounded(kind, amount))
}

export function formatQuantity(kind: ResourceKind, amount: number): string {
	const core = isPlural(kind, amount) ? 'cœurs' : 'cœur'
	return `${formatAmount(kind, amount)}\u00a0${kind === 'cpu' ? core : 'Go'}`
}

/** What someone typed in the displayed unit, whole numbers only. */
export function parseAmount(
	kind: ResourceKind,
	text: string,
): number | undefined {
	const digits = text.replace(/\s/g, '')
	return /^\d{1,7}$/.test(digits)
		? Number(digits) * displayedUnit[kind]
		: undefined
}

/** The next whole number in the displayed unit. */
export function roundUp(kind: ResourceKind, amount: number): number {
	return Math.ceil(amount / displayedUnit[kind]) * displayedUnit[kind]
}

/** With its sign, as in « +40 Go ». */
export function formatChange(kind: ResourceKind, change: number): string {
	const sign = change > 0 ? '+' : change < 0 ? '−' : ''
	return `${sign}${formatQuantity(kind, Math.abs(change))}`
}

const shareFormat = new Intl.NumberFormat('fr-FR', { style: 'percent' })

export function formatShare(share: number): string {
	return shareFormat.format(share)
}

export function isPlural(kind: ResourceKind, amount: number): boolean {
	return rounded(kind, amount) >= 2
}

const numberFormat = new Intl.NumberFormat('fr-FR', {
	maximumFractionDigits: 1,
})

function rounded(kind: ResourceKind, amount: number): number {
	return Math.round((amount / displayedUnit[kind]) * 10) / 10
}

function invalid(quantity: string): never {
	throw new TypeError(`Invalid quantity: ${quantity}`)
}
