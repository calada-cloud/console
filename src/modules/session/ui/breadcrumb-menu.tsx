import { Link } from '@tanstack/react-router'
import { Check, ChevronsUpDown, Search } from 'lucide-react'
import { Popover } from 'radix-ui'
import { type KeyboardEvent, type ReactNode, useRef, useState } from 'react'
import type { ProjectId } from '#/shared/domain/identifiers'
import { containsText } from '#/shared/domain/text'
import { menuContent } from '#/shared/ui/menu-styles'

export interface BreadcrumbEntry {
	readonly projectId: ProjectId
	readonly name: string
	readonly detail: string
	readonly selected: boolean
}

interface BreadcrumbMenuProps {
	readonly texts: {
		readonly change: string
		readonly search: string
		readonly heading: string
		readonly noResult: string
	}
	readonly entries: readonly BreadcrumbEntry[]
	readonly children: ReactNode
}

export function BreadcrumbMenu({
	texts,
	entries,
	children,
}: BreadcrumbMenuProps) {
	const [open, setOpen] = useState(false)
	const [query, setQuery] = useState('')
	const input = useRef<HTMLInputElement>(null)
	const list = useRef<HTMLUListElement>(null)
	const results = entries.filter(({ name }) => containsText(name, query))

	const toggle = (nextOpen: boolean) => {
		setOpen(nextOpen)
		if (nextOpen) setQuery('')
	}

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
		<Popover.Root open={open} onOpenChange={toggle}>
			<Popover.Trigger className="squircle flex min-h-9 min-w-0 cursor-pointer items-center gap-2 rounded-[9px] px-2 text-left hover:bg-secondary data-[state=open]:bg-secondary">
				<span className="sr-only">{texts.change}</span>
				{children}
				<ChevronsUpDown
					size={14}
					className="flex-none text-muted"
					aria-hidden
				/>
			</Popover.Trigger>
			<Popover.Content
				align="start"
				sideOffset={6}
				collisionPadding={8}
				aria-label={texts.heading}
				onKeyDown={moveFocus}
				className={`${menuContent} w-[288px] origin-(--radix-popover-content-transform-origin)`}
			>
				<form
					onSubmit={(event) => {
						event.preventDefault()
						list.current?.querySelector('a')?.click()
					}}
					className="flex items-center gap-2 rounded-[8px] border border-input px-2.5 focus-within:border-primary focus-within:outline focus-within:outline-primary"
				>
					<Search size={15} className="flex-none text-subtle" aria-hidden />
					<input
						ref={input}
						type="text"
						enterKeyHint="go"
						autoComplete="off"
						aria-label={texts.search}
						placeholder={texts.search}
						value={query}
						onChange={(event) => setQuery(event.target.value)}
						className="min-h-9 w-full min-w-0 outline-none placeholder:text-muted"
					/>
				</form>
				<div className="px-2.5 pt-3 pb-1.5 text-[12px] text-muted">
					{texts.heading}
				</div>
				<ul ref={list} className="max-h-72 overflow-y-auto">
					{results.map((entry) => (
						<li key={entry.projectId}>
							<Link
								to="/projets/$projet"
								params={{ projet: entry.projectId }}
								onClick={() => setOpen(false)}
								className="-outline-offset-2 flex min-h-9 items-center gap-2.5 rounded-[8px] px-2.5 hover:bg-secondary focus-visible:bg-secondary"
							>
								<span className="min-w-0 flex-1 truncate font-medium">
									{entry.name}
								</span>
								<span className="flex-none text-[13px] text-subtle">
									{entry.detail}
								</span>
								<Check
									size={16}
									className={
										entry.selected ? 'flex-none' : 'invisible flex-none'
									}
									aria-hidden
								/>
							</Link>
						</li>
					))}
				</ul>
				<p role="status" className="px-2.5 text-subtle not-empty:pb-2">
					{results.length === 0 && texts.noResult}
				</p>
			</Popover.Content>
		</Popover.Root>
	)
}
