export function normalizeText(text: string): string {
	return text
		.normalize('NFD')
		.replace(/\p{Diacritic}/gu, '')
		.toLowerCase()
		.trim()
}

/** French: "de Paul", but "d'Olivier". */
export function ofName(name: string): string {
	return /^[aeiouœæ]/.test(normalizeText(name)) ? `d'${name}` : `de ${name}`
}

export function containsText(text: string, query: string): boolean {
	return normalizeText(text).includes(normalizeText(query))
}
