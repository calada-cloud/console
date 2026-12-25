import type { ReactNode } from 'react'

interface MessageProps {
	readonly title: string
	readonly description: string
	readonly children?: ReactNode
}

export function Message({ title, description, children }: MessageProps) {
	return (
		<div role="alert" className="flex flex-col items-start gap-5">
			<div>
				<h1 className="font-semibold text-[28px] leading-[1.1] tracking-[-0.04em]">
					{title}
				</h1>
				<p className="mt-1.5 text-[14px] text-muted">{description}</p>
			</div>
			{children}
		</div>
	)
}
