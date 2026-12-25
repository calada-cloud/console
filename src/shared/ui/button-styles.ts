import { cva } from 'class-variance-authority'

export const button = cva(
	'squircle inline-flex cursor-pointer items-center justify-center gap-2 font-medium text-[14px] disabled:cursor-not-allowed disabled:bg-track disabled:text-subtle',
	{
		variants: {
			intent: {
				primary: 'rounded-[11px] bg-action px-[18px] text-on-action',
				secondary: 'rounded-[9px] bg-secondary px-4 text-foreground',
				'secondary-in-dialog':
					'rounded-[9px] bg-highlight px-4 text-foreground',
				danger: 'rounded-[11px] bg-danger-ink px-[18px] text-on-action',
				'danger-quiet': 'rounded-[9px] px-3 text-danger-ink hover:bg-secondary',
			},
			size: { medium: 'min-h-9', large: 'min-h-11' },
		},
		defaultVariants: { intent: 'primary', size: 'medium' },
	},
)
