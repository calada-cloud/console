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

/** The offset depends on the day: 03:00 UTC is 04:00 in winter and 05:00 in summer. */
export function formatUtcHour(hour: number, day: Date): string {
	const at = new Date(day)
	at.setUTCHours(hour, 0, 0, 0)
	return formatZonedTime(at)
}

function formatZonedTime(at: Date): string {
	return `à ${zonedTime.format(at)}`
}

function formatDay(at: Date, now: Date): string {
	const sameYear = at.getFullYear() === now.getFullYear()
	return (sameYear ? dayAndMonth : fullDate).format(at)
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
