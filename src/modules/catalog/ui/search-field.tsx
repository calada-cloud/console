import { Search } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { texts } from '../texts'

interface SearchFieldProps {
	readonly query: string
	readonly onSearch: (query: string) => void
}

export function SearchField({ query, onSearch }: SearchFieldProps) {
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
		<div className="flex h-11 items-center gap-2.5 rounded-[11px] border border-input bg-surface pr-2 pl-3.5 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-primary has-[input:focus-visible]:outline-offset-2">
			<Search size={17} className="flex-none text-muted" aria-hidden />
			<input
				ref={input}
				defaultValue={query}
				onChange={(event) => onSearch(event.target.value)}
				aria-label={texts.search.label}
				placeholder={texts.search.placeholder}
				autoComplete="off"
				className="h-full min-w-0 flex-1 text-ellipsis bg-transparent text-[15px] outline-none placeholder:text-muted"
			/>
			{query && (
				<button
					type="button"
					onClick={clear}
					className="min-h-[30px] flex-none cursor-pointer rounded-[7px] bg-secondary px-2.5 font-medium"
				>
					{texts.search.clear}
				</button>
			)}
		</div>
	)
}
