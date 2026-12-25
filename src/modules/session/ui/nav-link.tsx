import { createLink } from '@tanstack/react-router'
import type { LucideIcon } from 'lucide-react'
import type { ComponentProps } from 'react'

interface NavAnchorProps extends ComponentProps<'a'> {
	readonly icon: LucideIcon
	readonly count?: number | undefined
	/** The current page belongs to this entry without being it. */
	readonly open?: boolean
}

function NavAnchor({
	icon: Icon,
	count,
	open,
	children,
	...anchor
}: NavAnchorProps) {
	return (
		<a
			{...anchor}
			{...(open && { 'aria-current': true, 'data-status': 'active' })}
			className="squircle flex min-h-9 items-center gap-[11px] rounded-[8px] px-2.5 text-[14px] hover:bg-rail-accent/60 data-[status=active]:bg-rail-accent data-[status=active]:font-medium"
		>
			<Icon
				size={17}
				strokeWidth={1.7}
				className="flex-none text-soft"
				aria-hidden
			/>
			<span className="min-w-0 flex-1">{children}</span>
			{count !== undefined && (
				<span className="font-semibold text-[12px] text-soft tabular-nums">
					{count}
				</span>
			)}
		</a>
	)
}

export const NavLink = createLink(NavAnchor)
