import { describe, expect, it } from 'vitest'
import {
	formatDayAndTime,
	formatDayAndZonedTime,
	formatFileDay,
	formatMoment,
	formatPreciseTime,
	formatUtcHour,
	formatZonedMoment,
} from './moment'

const now = new Date(2026, 11, 24, 14, 18, 30)

describe('formatMoment', () => {
	it.each([
		[new Date(2026, 11, 24, 14, 18, 10), "À l'instant"],
		[new Date(2026, 11, 24, 14, 6, 12), 'Il y a 12 min'],
		[new Date(2026, 11, 24, 9, 48), "Aujourd'hui, 09:48"],
		[new Date(2026, 11, 23, 17, 42), 'Hier, 17:42'],
		[new Date(2026, 11, 21, 10, 5), 'Lundi, 10:05'],
		[new Date(2026, 11, 17, 10, 5), '17 déc., 10:05'],
		[new Date(2025, 11, 17, 10, 5), '17 déc. 2025, 10:05'],
	])('writes %s as %s', (at, text) => {
		expect(formatMoment(at, now)).toBe(text)
	})

	it('counts calendar days across a clock change', () => {
		expect(
			formatMoment(new Date(2026, 9, 24, 23, 0), new Date(2026, 9, 25, 22, 0)),
		).toBe('Hier, 23:00')
	})
})

describe('formatZonedMoment', () => {
	it.each([
		['2026-12-24T03:00:00Z', 'à 04:00 UTC+1'],
		['2026-12-23T14:00:00Z', 'à 15:00 UTC+1'],
		['2026-12-23T03:00:00Z', 'le 23 déc. à 04:00 UTC+1'],
		['2026-12-20T03:00:00Z', 'le 20 déc. à 04:00 UTC+1'],
		['2026-07-01T03:00:00Z', 'le 1er juil. à 05:00 UTC+2'],
	])('writes %s as %s', (at, text) => {
		expect(formatZonedMoment(new Date(at), now)).toBe(text)
	})
})

describe('formatUtcHour', () => {
	it.each([
		['2026-12-24T14:18:30Z', 'à 04:00 UTC+1'],
		['2026-07-01T14:18:30Z', 'à 05:00 UTC+2'],
	])('writes 03:00 UTC on %s as %s', (day, text) => {
		expect(formatUtcHour(3, new Date(day))).toBe(text)
	})
})

describe('formatDayAndZonedTime', () => {
	it.each([
		['2026-12-24T03:00:00Z', '24 décembre à 04:00 UTC+1'],
		['2026-07-01T03:00:00Z', '1er juillet à 05:00 UTC+2'],
	])('writes %s as %s', (at, text) => {
		expect(formatDayAndZonedTime(new Date(at))).toBe(text)
	})
})

describe('times in digits', () => {
	const at = new Date(2027, 0, 5, 7, 4, 9, 38)

	it('writes the day and the time, down to the millisecond when asked', () => {
		expect(formatDayAndTime(at)).toBe('05/01 07:04')
		expect(formatPreciseTime(at)).toBe('05/01 07:04:09.038')
		expect(formatFileDay(at)).toBe('2027-01-05')
	})
})
