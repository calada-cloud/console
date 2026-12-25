import { normalizeText } from '#/shared/domain/text'

const pause = 700

export interface Typed {
	readonly text: string
	readonly at: number
}

export const isTyping = (typed: Typed, now: number) =>
	typed.text !== '' && now - typed.at < pause

export const type = (typed: Typed, key: string, now: number): Typed => ({
	text: isTyping(typed, now) ? typed.text + key : key,
	at: now,
})

/** The same letter again goes to the next label that starts with it. */
export function findTyped(
	labels: readonly string[],
	current: number,
	{ text }: Typed,
): number {
	const [letter = ''] = text
	const repeated = text === letter.repeat(text.length)
	const searched = normalizeText(repeated ? letter : text)
	const from = repeated ? current + 1 : current
	const matches = labels.flatMap((label, index) =>
		normalizeText(label).startsWith(searched) ? [index] : [],
	)
	return matches.find((index) => index >= from) ?? matches[0] ?? current
}
