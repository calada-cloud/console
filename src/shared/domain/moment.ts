const minute = 60_000
const day = 24 * 60 * minute

const time = new Intl.DateTimeFormat('fr-FR', { timeStyle: 'short' })
const zonedTime = new Intl.DateTimeFormat('fr-FR', {
	hour: '2-digit',
	minute: '2-digit',
	timeZoneName: 'short',
})
const weekday = new Intl.DateTimeFormat('fr-FR', { weekday: 'long' })
const dayAndMonth = new Intl.DateTimeFormat('fr-FR', {
	day: 'numeric',
	month: 'short',
})
const shortMonth = new Intl.DateTimeFormat('fr-FR', { month: 'short' })
const dayAndLongMonth = new Intl.DateTimeFormat('fr-FR', {
	day: 'numeric',
	month: 'long',
})
const fullDate = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' })

export function formatMoment(at: Date, now: Date): string {
	const minutes = Math.floor((now.getTime() - at.getTime()) / minute)
	if (minutes < 1) return "À l'instant"
	if (minutes < 60) return `Il y a ${minutes} min`

	const days = daysBetween(at, now)
	if (days === 0) return `Aujourd'hui, ${time.format(at)}`
	if (days === 1) return `Hier, ${time.format(at)}`
	return `${days < 7 ? capitalize(weekday.format(at)) : formatDay(at, now)}, ${time.format(at)}`
}

/** For hours fixed by the platform in UTC. Under a day old, the hour is enough. */
export function formatZonedMoment(at: Date, now: Date): string {
	const hour = formatZonedTime(at)
	return now.getTime() - at.getTime() < day
		? hour
		: `le ${formatDay(at, now)} ${hour}`
}

export function formatShortMonth(at: Date): string {
	return shortMonth.format(at)
}

export function formatDayAndMonth(at: Date): string {
	return ordinal(dayAndMonth.format(at))
}

export function formatDayAndZonedTime(at: Date): string {
	return `${ordinal(dayAndLongMonth.format(at))} ${formatZonedTime(at)}`
}

/** The offset depends on the day: 03:00 UTC is 04:00 in winter and 05:00 in summer. */
export function formatUtcHour(hour: number, day: Date): string {
	const at = new Date(day)
	at.setUTCHours(hour, 0, 0, 0)
	return formatZonedTime(at)
}

/** « 23/12 23:41 » */
export function formatDayAndTime(at: Date): string {
	return `${digits(at.getDate())}/${digits(at.getMonth() + 1)} ${digits(at.getHours())}:${digits(at.getMinutes())}`
}

/** « 24/12 22:42:58.780 », to put entries in order. */
export function formatPreciseTime(at: Date): string {
	return `${formatDayAndTime(at)}:${digits(at.getSeconds())}.${digits(at.getMilliseconds(), 3)}`
}

/** « 2026-12-24 », for the name of a file. */
export function formatFileDay(at: Date): string {
	return `${at.getFullYear()}-${digits(at.getMonth() + 1)}-${digits(at.getDate())}`
}

function digits(value: number, length = 2): string {
	return String(value).padStart(length, '0')
}

function formatZonedTime(at: Date): string {
	return `à ${zonedTime.format(at)}`
}

function formatDay(at: Date, now: Date): string {
	const sameYear = at.getFullYear() === now.getFullYear()
	return ordinal((sameYear ? dayAndMonth : fullDate).format(at))
}

/** French writes the first of the month « 1er ». */
function ordinal(date: string): string {
	return date.replace(/^1 /, '1er ')
}

function daysBetween(at: Date, now: Date): number {
	return Math.round((startOfDay(now) - startOfDay(at)) / day)
}

function startOfDay(date: Date): number {
	return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
}

function capitalize(text: string): string {
	return text.charAt(0).toUpperCase() + text.slice(1)
}
