import { cva, type VariantProps } from 'class-variance-authority'
import { PixelIcon } from './pixel-icon'
import type { PixelIconName } from './pixel-icons'

const raised = cva(
	'flex flex-none items-center justify-center rounded-[6px] bg-surface shadow-raised',
	{
		variants: {
			size: { medium: 'size-[72px]', large: 'size-[92px]' },
			tilt: { left: '-rotate-[5deg]', right: 'rotate-[5deg]', none: '' },
		},
	},
)

const iconSizes = { medium: 46, large: 60 }

interface RaisedIconProps {
	readonly name: PixelIconName
	readonly size: keyof typeof iconSizes
	readonly tilt: NonNullable<VariantProps<typeof raised>['tilt']>
}

export function RaisedIcon({ name, size, tilt }: RaisedIconProps) {
	return (
		<span aria-hidden className={raised({ size, tilt })}>
			<PixelIcon name={name} size={iconSizes[size]} />
		</span>
	)
}
