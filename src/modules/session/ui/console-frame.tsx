import { Menu, X } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { type ReactNode, useState } from 'react'
import { CaladaMark } from '#/shared/ui/calada-mark'
import { texts } from '../texts'

interface ConsoleFrameProps {
	readonly navigation: ReactNode
	readonly location: string
	readonly children: ReactNode
}

const iconButton =
	'flex size-11 cursor-pointer items-center justify-center rounded-[9px]'

export function ConsoleFrame({
	navigation,
	location,
	children,
}: ConsoleFrameProps) {
	return (
		<div className="min-h-screen lg:flex">
			<a
				href="#contenu"
				className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-30 focus:rounded-[9px] focus:bg-white focus:px-4 focus:py-2.5 focus:text-[14px]"
			>
				{texts.skipToContent}
			</a>
			<div className="hidden w-[257px] flex-none border-border border-r bg-rail lg:block">
				<div className="sticky top-0 h-screen overflow-y-auto">
					{navigation}
				</div>
			</div>
			<header className="sticky top-0 z-10 flex min-h-14 items-center justify-between border-border border-b bg-rail pr-1.5 pl-4 lg:hidden">
				<span className="flex items-center gap-[9px]">
					<CaladaMark />
					<span className="font-bold text-[18px] leading-none tracking-[-0.04em]">
						{texts.productName}
					</span>
				</span>
				<MobilePanel location={location}>{navigation}</MobilePanel>
			</header>
			<main
				id="contenu"
				tabIndex={-1}
				className="min-w-0 flex-1 leading-[normal] outline-none"
			>
				{children}
			</main>
		</div>
	)
}

interface MobilePanelProps {
	readonly location: string
	readonly children: ReactNode
}

function MobilePanel({ location, children }: MobilePanelProps) {
	const [panel, setPanel] = useState({ open: false, location })
	if (panel.location !== location) setPanel({ open: false, location })

	return (
		<Dialog.Root
			open={panel.open}
			onOpenChange={(open) => setPanel({ open, location })}
		>
			<Dialog.Trigger aria-label={texts.openMenu} className={iconButton}>
				<Menu size={20} aria-hidden />
			</Dialog.Trigger>
			<Dialog.Portal>
				<Dialog.Overlay className="fixed inset-0 z-10 bg-foreground/40 data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in lg:hidden" />
				<Dialog.Content
					aria-describedby={undefined}
					className="fixed inset-y-0 left-0 z-10 w-[288px] max-w-[85vw] overflow-y-auto bg-rail data-[state=closed]:animate-panel-out data-[state=open]:animate-panel-in lg:hidden"
				>
					<Dialog.Title className="sr-only">{texts.navigation}</Dialog.Title>
					{children}
					<Dialog.Close
						aria-label={texts.closeMenu}
						className={`${iconButton} absolute top-1.5 right-1.5`}
					>
						<X size={20} aria-hidden />
					</Dialog.Close>
				</Dialog.Content>
			</Dialog.Portal>
		</Dialog.Root>
	)
}
