export function normalizeText(text: string): string {
	return text
		.normalize('NFD')
		.replace(/\p{Diacritic}/gu, '')
		.toLowerCase()
		.trim()
}

export function containsText(text: string, query: string): boolean {
	return normalizeText(text).includes(normalizeText(query))
}
