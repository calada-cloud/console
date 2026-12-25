import { type CatalogEntry, type Category, categories } from '../domain/catalog'
import { texts } from '../texts'

interface CategoryFilterProps {
	readonly entries: readonly CatalogEntry[]
	readonly selected: Category | undefined
	readonly onSelect: (category: Category | undefined) => void
}

export function CategoryFilter({
	entries,
	selected,
	onSelect,
}: CategoryFilterProps) {
	return (
		<fieldset className="flex flex-wrap gap-1.5">
			<legend className="sr-only">{texts.category}</legend>
			<CategoryButton
				label={texts.allCategories}
				count={entries.length}
				pressed={selected === undefined}
				onPress={() => onSelect(undefined)}
			/>
			{categories.map((category) => (
				<CategoryButton
					key={category}
					label={texts.categories[category]}
					count={entries.filter((entry) => entry.category === category).length}
					pressed={selected === category}
					onPress={() => onSelect(category)}
				/>
			))}
		</fieldset>
	)
}

interface CategoryButtonProps {
	readonly label: string
	readonly count: number
	readonly pressed: boolean
	readonly onPress: () => void
}

function CategoryButton({
	label,
	count,
	pressed,
	onPress,
}: CategoryButtonProps) {
	return (
		<button
			type="button"
			aria-pressed={pressed}
			onClick={onPress}
			className="group min-h-[34px] cursor-pointer rounded-[9px] border border-border-strong bg-surface px-3 font-medium hover:border-input aria-pressed:border-action aria-pressed:bg-action aria-pressed:text-on-action"
		>
			{label}{' '}
			<span className="ml-[3px] font-normal text-muted tabular-nums group-aria-pressed:text-on-action-muted">
				{count}
			</span>
		</button>
	)
}
