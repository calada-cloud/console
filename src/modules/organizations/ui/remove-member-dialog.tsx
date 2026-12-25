import type { ReactNode } from 'react'
import { Dialog } from '#/shared/ui/dialog'
import { texts } from '../texts'

interface RemoveMemberDialogProps {
	readonly person: string
	readonly title: string
	readonly description: string
	readonly children: (close: (focus: HTMLElement | null) => void) => ReactNode
}

export function RemoveMemberDialog({
	person,
	...dialog
}: RemoveMemberDialogProps) {
	return (
		<Dialog
			{...dialog}
			trigger={
				<button
					type="button"
					aria-label={texts.remove.label(person)}
					className="-mr-2 min-h-8 cursor-pointer rounded-[8px] px-2 font-medium text-danger-ink hover:bg-secondary"
				>
					{texts.remove.open}
				</button>
			}
		/>
	)
}
