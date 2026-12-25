import { type ReactNode, useId } from 'react'

interface SectionProps {
	readonly id?: string
	readonly title: string
	readonly hint?: string
	readonly children: ReactNode
}

export function Section({ id, title, hint, children }: SectionProps) {
	const titleId = useId()
	return (
		<section id={id} aria-labelledby={titleId} className="scroll-mt-20">
			<h2 id={titleId} className="mb-3.5 text-section-title">
				{title}{' '}
				{hint && <span className="ml-1.5 font-normal text-muted">{hint}</span>}
			</h2>
			{children}
		</section>
	)
}
