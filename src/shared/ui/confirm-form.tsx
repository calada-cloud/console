import type { ReactNode } from 'react'
import { button } from './button-styles'
import { DialogActions } from './dialog'

interface ConfirmFormProps {
	readonly submit: string
	readonly pending: string
	readonly isPending: boolean
	readonly error: string | undefined
	readonly onConfirm: () => void
	readonly children?: ReactNode
}

/** The end of a dialog that asks before something is lost. */
export function ConfirmForm({
	submit,
	pending,
	isPending,
	error,
	onConfirm,
	children,
}: ConfirmFormProps) {
	return (
		<form
			onSubmit={(event) => {
				event.preventDefault()
				if (!isPending) onConfirm()
			}}
		>
			{children}
			<DialogActions error={error}>
				<button
					type="submit"
					aria-disabled={isPending}
					className={button({ intent: 'danger' })}
				>
					{isPending ? pending : submit}
				</button>
			</DialogActions>
		</form>
	)
}
