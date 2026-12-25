import { cva, type VariantProps } from 'class-variance-authority'
import { Search } from 'lucide-react'
import { useEffect, useRef } from 'react'

const field = cva(
	'flex items-center gap-2.5 border border-input bg-surface has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-primary has-[input:focus-visible]:outline-offset-2',
	{
		variants: {
			density: {
				comfortable: 'h-11 rounded-[11px] pr-2 pl-3.5 text-[15px]',
				dense: 'h-10 rounded-[9px] pr-1.5 pl-3 font-mono text-[13px]',
			},
		},
		defaultVariants: { density: 'comfortable' },
	},
)

interface SearchFieldProps extends VariantProps<typeof field> {
	readonly texts: {
		readonly label: string
		readonly placeholder: string
		readonly clear: string
	}
	readonly query: string
	readonly onSearch: (query: string) => void
}

export function SearchField({
	density,
	texts,
	query,
	onSearch,
}: SearchFieldProps) {
	const input = useRef<HTMLInputElement>(null)

	// The URL follows the typing with a delay: writing it back would drop letters.
	useEffect(() => {
		if (input.current && input.current !== document.activeElement)
			input.current.value = query
	}, [query])

	const clear = () => {
		if (!input.current) return
		input.current.value = ''
		input.current.focus()
		onSearch('')
	}

	return (
		<div className={field({ density })}>
			<Search size={17} className="flex-none text-muted" aria-hidden />
			<input
				ref={input}
				defaultValue={query}
				onChange={(event) => onSearch(event.target.value)}
				aria-label={texts.label}
				placeholder={texts.placeholder}
				autoComplete="off"
				spellCheck={false}
				className="h-full min-w-0 flex-1 text-ellipsis bg-transparent outline-none placeholder:text-muted"
			/>
			{query && (
				<button
					type="button"
					onClick={clear}
					className="min-h-[30px] flex-none cursor-pointer rounded-[7px] bg-secondary px-2.5 font-medium font-sans text-[13px]"
				>
					{texts.clear}
				</button>
			)}
		</div>
	)
}
