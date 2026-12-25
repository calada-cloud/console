import { Menu, X } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { type ReactNode, useState } from 'react'
import { texts } from '../texts'

interface ConsoleFrameProps {
	readonly breadcrumb: ReactNode
	readonly search: ReactNode
	readonly account: ReactNode
	readonly navigation: ReactNode
	readonly location: string
	readonly children: ReactNode
}

const iconButton =
	'flex size-11 cursor-pointer items-center justify-center rounded-[9px]'

export function ConsoleFrame({
	breadcrumb,
	search,
	account,
	navigation,
	location,
	children,
}: ConsoleFrameProps) {
	return (
		<div className="min-h-screen">
			<a
				href="#contenu"
				className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-30 focus:rounded-[9px] focus:bg-white focus:px-4 focus:py-2.5 focus:text-[14px]"
			>
				{texts.skipToContent}
			</a>
			<header className="sticky top-0 z-10 flex h-14 items-center gap-2 border-border border-b bg-rail pr-1.5 pl-4 lg:pl-[18px]">
				{breadcrumb}
				<div className="flex flex-none items-center md:gap-2">
					{search}
					{account}
					<MobilePanel location={location}>{navigation}</MobilePanel>
				</div>
			</header>
			<div className="lg:flex">
				<div className="sticky top-14 hidden h-[calc(100vh-56px)] w-[257px] flex-none overflow-y-auto border-border border-r bg-rail lg:block">
					{navigation}
				</div>
				<main
					id="contenu"
					tabIndex={-1}
					className="min-w-0 flex-1 scroll-mt-14 outline-none"
				>
					{children}
				</main>
			</div>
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
			<Dialog.Trigger
				aria-label={texts.openMenu}
				className={`${iconButton} flex-none lg:hidden`}
			>
				<Menu size={20} aria-hidden />
			</Dialog.Trigger>
			<Dialog.Portal>
				<Dialog.Overlay className="fixed inset-0 z-10 bg-foreground/40 data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in lg:hidden" />
				<Dialog.Content
					aria-describedby={undefined}
					className="fixed inset-y-0 left-0 z-10 w-[288px] flex max-w-[85vw] flex-col overflow-y-auto bg-rail data-[state=closed]:animate-panel-out data-[state=open]:animate-panel-in lg:hidden"
				>
					<div className="flex h-14 flex-none items-center justify-between pr-1.5 pl-5">
						<Dialog.Title className="font-semibold text-[16px]">
							{texts.menu}
						</Dialog.Title>
						<Dialog.Close aria-label={texts.closeMenu} className={iconButton}>
							<X size={20} aria-hidden />
						</Dialog.Close>
					</div>
					<div className="flex-1">{children}</div>
				</Dialog.Content>
			</Dialog.Portal>
		</Dialog.Root>
	)
}
