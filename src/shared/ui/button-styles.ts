import { cva } from 'class-variance-authority'

export const button = cva(
	'squircle inline-flex cursor-pointer items-center justify-center gap-2 font-medium text-[14px]',
	{
		variants: {
			intent: {
				primary: 'rounded-[11px] bg-action px-[18px] text-on-action',
				secondary: 'rounded-[9px] bg-secondary px-4 text-foreground',
			},
			size: { medium: 'min-h-9', large: 'min-h-11' },
		},
		defaultVariants: { intent: 'primary', size: 'medium' },
	},
)
