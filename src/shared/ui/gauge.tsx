import { cva, type VariantProps } from 'class-variance-authority'

const gauge = cva('h-1.5 overflow-hidden rounded-[3px]', {
	variants: { on: { background: 'bg-track', tile: 'bg-surface' } },
	defaultVariants: { on: 'background' },
})

interface GaugeProps extends VariantProps<typeof gauge> {
	readonly share: number
	readonly attention?: boolean
}

export function Gauge({ share, on, attention = false }: GaugeProps) {
	return (
		<div aria-hidden className={gauge({ on })}>
			<div
				className={`h-full ${attention ? 'bg-attention' : 'bg-foreground'}`}
				style={{ width: `${share * 100}%` }}
			/>
		</div>
	)
}
