import { type PixelIconName, pixelIcons } from './pixel-icons'

interface PixelIconProps {
	readonly name: PixelIconName
	readonly size: number
}

export function PixelIcon({ name, size }: PixelIconProps) {
	const { colors, rows } = pixelIcons[name]
	const layers = [
		[colors.o, pathOf(rows, 'o')],
		[colors.d, pathOf(rows, 'd')],
		[colors.l, pathOf(rows, 'l')],
		['#FFFFFF', pathOf(rows, 'w')],
	]

	return (
		<svg
			width={size}
			height={size}
			viewBox="0 0 12 12"
			shapeRendering="crispEdges"
			aria-hidden
		>
			{layers.map(([color, path]) => (
				<path key={color} d={path} fill={color} />
			))}
		</svg>
	)
}

function pathOf(rows: readonly string[], layer: string): string {
	return rows
		.flatMap((row, y) =>
			[...row].map((cell, x) => (cell === layer ? `M${x} ${y}h1v1h-1z` : '')),
		)
		.join('')
}
