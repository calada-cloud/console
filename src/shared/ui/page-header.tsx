import type { ReactNode } from 'react'

interface PageHeaderProps {
	readonly title: string
	readonly description?: ReactNode
	readonly action?: ReactNode
}

export function PageHeader({ title, description, action }: PageHeaderProps) {
	return (
		<header className="flex flex-wrap items-start justify-between gap-5">
			<div className="min-w-0">
				<h1 className="text-page-title">{title}</h1>
				{description && (
					<p className="mt-1.5 text-[14px] text-muted">{description}</p>
				)}
			</div>
			{action}
		</header>
	)
}
