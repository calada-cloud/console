import { cva, type VariantProps } from 'class-variance-authority'
import type { ReactNode } from 'react'

const status = cva('flex items-center gap-1.5 text-[13px]', {
	variants: {
		tone: {
			success: 'text-success',
			attention: 'text-attention-ink',
			danger: 'text-danger-ink',
			running: 'text-link',
			unknown: 'text-subtle',
		},
	},
})

const dot = cva('size-[7px] flex-none rounded-full', {
	variants: {
		tone: {
			success: 'bg-success',
			attention: 'bg-attention',
			danger: 'bg-danger',
			running: 'bg-primary',
			unknown: 'bg-faint',
		},
	},
})

export type Tone = NonNullable<VariantProps<typeof status>['tone']>

interface StatusLabelProps {
	readonly tone: Tone
	readonly children: ReactNode
}

export function StatusLabel({ tone, children }: StatusLabelProps) {
	return (
		<span className={status({ tone })}>
			<span aria-hidden className={dot({ tone })} />
			{children}
		</span>
	)
}
