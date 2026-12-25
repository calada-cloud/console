import { X } from 'lucide-react'
import { Dialog as RadixDialog } from 'radix-ui'
import { type ReactNode, useRef, useState } from 'react'
import { button } from './button-styles'
import { texts } from './texts'

/** The focus goes back to the trigger, or to `focus` when the trigger is gone. */
type Close = (focus?: HTMLElement | null) => void

interface DialogProps {
	readonly trigger: ReactNode
	readonly title: string
	readonly description: ReactNode
	/** Mounted when the dialog opens, so that its state starts afresh. */
	readonly children: (close: Close) => ReactNode
}

export function Dialog({ trigger, title, description, children }: DialogProps) {
	const [open, setOpen] = useState(false)
	const nextFocus = useRef<HTMLElement>(null)
	const close: Close = (focus = null) => {
		nextFocus.current = focus
		setOpen(false)
	}

	return (
		<RadixDialog.Root open={open} onOpenChange={setOpen}>
			<RadixDialog.Trigger asChild>{trigger}</RadixDialog.Trigger>
			<RadixDialog.Portal>
				<RadixDialog.Overlay className="fixed inset-0 z-20 bg-scrim data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in" />
				<RadixDialog.Content
					onCloseAutoFocus={(event) => {
						if (!nextFocus.current) return
						event.preventDefault()
						nextFocus.current.focus()
					}}
					className="fixed inset-0 z-20 m-auto h-fit max-h-[calc(100dvh-32px)] w-[min(480px,calc(100vw-32px))] overflow-y-auto rounded-[14px] border border-border bg-popover p-5 text-[14px] outline-none data-[state=closed]:animate-menu-out data-[state=open]:animate-menu-in"
				>
					<RadixDialog.Title className="break-words pr-9 text-section-title">
						{title}
					</RadixDialog.Title>
					<RadixDialog.Description className="mt-1 mb-5 text-muted leading-normal">
						{description}
					</RadixDialog.Description>
					{children(close)}
					{/* Last, so that the focus starts on the first field. */}
					<RadixDialog.Close
						aria-label={texts.close}
						className="absolute top-3.5 right-3.5 flex size-9 cursor-pointer items-center justify-center rounded-[9px] hover:bg-secondary"
					>
						<X size={18} aria-hidden />
					</RadixDialog.Close>
				</RadixDialog.Content>
			</RadixDialog.Portal>
		</RadixDialog.Root>
	)
}

interface DialogActionsProps {
	readonly error: string | undefined
	readonly children: ReactNode
}

export function DialogActions({ error, children }: DialogActionsProps) {
	return (
		<div className="mt-6">
			{error && (
				<p role="alert" className="mb-3 text-danger-ink">
					{error}
				</p>
			)}
			<div className="flex flex-wrap justify-end gap-2">
				<RadixDialog.Close
					className={button({ intent: 'secondary-in-dialog' })}
				>
					{texts.cancel}
				</RadixDialog.Close>
				{children}
			</div>
		</div>
	)
}
