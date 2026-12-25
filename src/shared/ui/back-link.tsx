import { createLink } from '@tanstack/react-router'
import { ChevronLeft } from 'lucide-react'
import type { ComponentProps } from 'react'

function BackAnchor({ children, ...anchor }: ComponentProps<'a'>) {
	return (
		<a
			{...anchor}
			className="-mt-2 -mb-3 -ml-2 inline-flex min-h-8 items-center gap-1.5 self-start rounded-[7px] px-2 font-medium text-muted hover:text-foreground"
		>
			<ChevronLeft size={14} aria-hidden />
			{children}
		</a>
	)
}

export const BackLink = createLink(BackAnchor)
