import { Search } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { useEffect, useState } from 'react'
import { menuContent } from '#/shared/ui/menu-styles'
import { texts } from '../texts'
import { type SearchGroup, SearchList } from './search-list'

const shortcut = navigator.userAgent.includes('Mac') ? '⌘K' : 'Ctrl K'

export function SearchBar({
	groups,
}: {
	readonly groups: readonly SearchGroup[]
}) {
	const [open, setOpen] = useState(false)

	useEffect(() => {
		const toggle = (event: KeyboardEvent) => {
			if (!(event.metaKey || event.ctrlKey) || event.key !== 'k') return
			event.preventDefault()
			setOpen((current) => !current)
		}
		document.addEventListener('keydown', toggle)
		return () => document.removeEventListener('keydown', toggle)
	}, [])

	return (
		<Dialog.Root open={open} onOpenChange={setOpen}>
			<Dialog.Trigger
				aria-keyshortcuts="Meta+K Control+K"
				className="squircle flex size-11 flex-none cursor-pointer items-center justify-center gap-2 rounded-[9px] text-subtle md:h-9 md:w-[260px] md:justify-start md:border md:border-input md:bg-white md:px-2.5 md:hover:border-subtle"
			>
				<Search className="size-5 flex-none md:size-[15px]" aria-hidden />
				<span className="flex-1 text-left text-[14px] max-md:sr-only">
					{texts.search.open}
				</span>
				<kbd aria-hidden className="font-sans text-[12px] max-md:hidden">
					{shortcut}
				</kbd>
			</Dialog.Trigger>
			<Dialog.Portal>
				<Dialog.Overlay className="fixed inset-0 z-20 bg-foreground/40 data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in" />
				<Dialog.Content
					aria-describedby={undefined}
					className={`${menuContent} fixed top-[14vh] left-1/2 w-[calc(100%-32px)] max-w-lg -translate-x-1/2`}
				>
					<Dialog.Title className="sr-only">{texts.search.open}</Dialog.Title>
					<SearchList
						label={texts.search.label}
						noResult={texts.search.noResult}
						groups={groups}
						onOpenEntry={() => setOpen(false)}
					/>
				</Dialog.Content>
			</Dialog.Portal>
		</Dialog.Root>
	)
}
