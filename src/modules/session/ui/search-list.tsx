import { Link, type LinkProps } from '@tanstack/react-router'
import { Check, type LucideIcon, Search } from 'lucide-react'
import { type KeyboardEvent, useId, useRef, useState } from 'react'
import { containsText } from '#/shared/domain/text'

export interface SearchEntry {
	readonly name: string
	readonly detail: string
	readonly link: LinkProps
	readonly icon?: LucideIcon
	readonly selected?: boolean
}

export interface SearchGroup {
	readonly heading: string
	readonly entries: readonly SearchEntry[]
}

interface SearchListProps {
	readonly label: string
	readonly noResult: string
	readonly groups: readonly SearchGroup[]
	readonly onOpenEntry: () => void
}

export function SearchList({
	label,
	noResult,
	groups,
	onOpenEntry,
}: SearchListProps) {
	const id = useId()
	const [query, setQuery] = useState('')
	const input = useRef<HTMLInputElement>(null)
	const list = useRef<HTMLDivElement>(null)
	const results = groups
		.map(({ heading, entries }) => ({
			heading,
			entries: entries.filter(({ name }) => containsText(name, query)),
		}))
		.filter(({ entries }) => entries.length > 0)

	const moveFocus = (event: KeyboardEvent) => {
		if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
		event.preventDefault()
		const step = event.key === 'ArrowDown' ? 1 : -1
		const stops = [
			input.current,
			...(list.current?.querySelectorAll('a') ?? []),
		]
		const current = stops.findIndex((stop) => stop?.matches(':focus'))
		stops.at((current + step) % stops.length)?.focus()
	}

	return (
		<>
			<form
				onSubmit={(event) => {
					event.preventDefault()
					list.current?.querySelector('a')?.click()
				}}
				className="peer flex items-center gap-2 rounded-[8px] border border-input px-2.5 focus-within:border-primary focus-within:outline focus-within:outline-primary"
			>
				<Search size={15} className="flex-none text-subtle" aria-hidden />
				<input
					ref={input}
					type="text"
					enterKeyHint="go"
					autoComplete="off"
					aria-label={label}
					placeholder={label}
					value={query}
					onChange={(event) => setQuery(event.target.value)}
					onKeyDown={moveFocus}
					className="min-h-9 w-full min-w-0 outline-none placeholder:text-muted"
				/>
			</form>
			<div
				ref={list}
				className="max-h-[min(380px,60dvh)] overflow-y-auto peer-focus-within:[&>div:first-child_li:first-child>a]:bg-highlight"
			>
				{results.map(({ heading, entries }, index) => (
					<div key={heading}>
						<div
							id={`${id}-${index}`}
							className="px-2.5 pt-3 pb-1.5 text-[12px] text-muted"
						>
							{heading}
						</div>
						<ul aria-labelledby={`${id}-${index}`}>
							{entries.map(({ name, detail, link, icon: Icon, selected }) => (
								<li key={`${name} ${detail}`}>
									<Link
										{...link}
										onClick={onOpenEntry}
										onKeyDown={moveFocus}
										className="-outline-offset-2 flex min-h-9 items-center gap-2.5 rounded-[8px] px-2.5 hover:bg-highlight focus-visible:bg-highlight"
									>
										{Icon && (
											<Icon
												size={16}
												strokeWidth={1.7}
												className="flex-none text-soft"
												aria-hidden
											/>
										)}
										<span className="min-w-0 flex-1 truncate font-medium">
											{name}
										</span>
										<span className="flex-none text-[13px] text-subtle">
											{detail}
										</span>
										{selected !== undefined && (
											<Check
												size={16}
												className={
													selected ? 'flex-none' : 'invisible flex-none'
												}
												aria-hidden
											/>
										)}
									</Link>
								</li>
							))}
						</ul>
					</div>
				))}
			</div>
			<p role="status" className="px-2.5 text-subtle not-empty:py-2.5">
				{results.length === 0 && noResult}
			</p>
		</>
	)
}
