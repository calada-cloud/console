import { type ReactNode, useId } from 'react'

interface SectionProps {
	readonly id?: string
	readonly title: string
	readonly hint?: string
	readonly action?: ReactNode
	readonly children: ReactNode
}

export function Section({ id, title, hint, action, children }: SectionProps) {
	const titleId = useId()
	return (
		<section id={id} aria-labelledby={titleId} className="scroll-mt-20">
			<div className="mb-3.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
				<h2 id={titleId} className="text-section-title">
					{title}{' '}
					{hint && (
						<span className="ml-1.5 font-normal text-muted">{hint}</span>
					)}
				</h2>
				{action}
			</div>
			{children}
		</section>
	)
}
