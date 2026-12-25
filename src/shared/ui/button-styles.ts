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
				outline:
					'rounded-[9px] border border-border-strong bg-surface px-3 text-foreground hover:bg-secondary aria-pressed:border-primary aria-pressed:bg-primary-soft',
				danger: 'rounded-[11px] bg-danger-ink px-[18px] text-on-action',
				'danger-quiet': 'rounded-[9px] px-3 text-danger-ink hover:bg-secondary',
			},
			size: { small: 'min-h-[30px]', medium: 'min-h-9', large: 'min-h-11' },
		},
		defaultVariants: { intent: 'primary', size: 'medium' },
	},
)
