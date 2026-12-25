import { type ReactNode, useId } from 'react'

interface CardProps {
	readonly title: string
	readonly aside?: ReactNode
	readonly children: ReactNode
}

/** A dense block of the infrastructure pages. The content sets its own padding, except a failed `Loadable`. */
export function Card({ title, aside, children }: CardProps) {
	const titleId = useId()
	return (
		<section
			aria-labelledby={titleId}
			className="squircle min-w-0 overflow-hidden rounded-[11px] border border-border bg-surface [&>[role=alert]]:px-3.5 [&>[role=alert]]:pb-3.5"
		>
			<div className="flex min-h-[38px] flex-wrap items-center justify-between gap-x-3 px-3.5 pt-2.5 pb-2">
				<h2 id={titleId} className="font-semibold text-[14px]">
					{title}
				</h2>
				{aside && <div className="text-muted tabular-nums">{aside}</div>}
			</div>
			{children}
		</section>
	)
}

export const cardLink =
	'font-normal text-link underline-offset-2 hover:underline'
