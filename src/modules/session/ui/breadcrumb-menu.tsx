import { ChevronsUpDown } from 'lucide-react'
import { Popover } from 'radix-ui'
import { type ReactNode, useState } from 'react'
import { menuContent } from '#/shared/ui/menu-styles'
import { type SearchEntry, SearchList } from './search-list'

interface BreadcrumbMenuProps {
	readonly texts: {
		readonly change: string
		readonly search: string
		readonly heading: string
		readonly noResult: string
	}
	readonly entries: readonly SearchEntry[]
	readonly footer?: ((close: () => void) => ReactNode) | undefined
	readonly children: ReactNode
}

export function BreadcrumbMenu({
	texts,
	entries,
	footer,
	children,
}: BreadcrumbMenuProps) {
	const [open, setOpen] = useState(false)

	return (
		<Popover.Root open={open} onOpenChange={setOpen}>
			<Popover.Trigger className="squircle flex min-h-9 min-w-0 cursor-pointer items-center gap-2 rounded-[9px] px-2 text-left hover:bg-rail-accent data-[state=open]:bg-rail-accent">
				<span className="sr-only">{texts.change}</span>
				{children}
				<ChevronsUpDown
					size={14}
					className="flex-none text-subtle"
					aria-hidden
				/>
			</Popover.Trigger>
			<Popover.Content
				align="start"
				sideOffset={6}
				collisionPadding={8}
				aria-label={texts.heading}
				className={`${menuContent} w-[288px] origin-(--radix-popover-content-transform-origin)`}
			>
				<SearchList
					label={texts.search}
					noResult={texts.noResult}
					groups={[{ heading: texts.heading, entries }]}
					onOpenEntry={() => setOpen(false)}
				/>
				{footer && (
					<div className="mt-1 border-border border-t pt-1">
						{footer(() => setOpen(false))}
					</div>
				)}
			</Popover.Content>
		</Popover.Root>
	)
}
