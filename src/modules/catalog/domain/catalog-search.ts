import { normalizeText } from '#/shared/domain/text'
import type { CatalogEntry, Category } from './catalog'

const emptyWords = new Set(
	'de des du la le les un une mes mon ma et ou pour en au aux avec'.split(' '),
)

export function searchCatalog(
	entries: readonly CatalogEntry[],
	query: string,
	categoryNames: Readonly<Record<Category, string>>,
): readonly CatalogEntry[] {
	const words = searchWords(query)
	return entries.filter(({ title, summary, keywords, category }) => {
		const text = normalizeText(
			[title, summary, keywords, categoryNames[category]].join(' '),
		)
		return words.every((word) => text.includes(word))
	})
}

export function searchWords(query: string): readonly string[] {
	return normalizeText(query)
		.split(/[^\p{L}\p{N}]+/u)
		.filter((word) => word.length > 1 && !emptyWords.has(word))
		.map(singular)
}

function singular(word: string): string {
	return word.length > 3 ? word.replace(/[sx]$/, '') : word
}
