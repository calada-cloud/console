import { formatDayAndMonth } from '#/shared/domain/moment'
import { formatChange, formatQuantity } from '#/shared/domain/resources'
import { Card } from '#/shared/ui/card'
import { Loadable, type Loading } from '#/shared/ui/loadable'
import { Skeleton } from '#/shared/ui/skeleton'
import { type MemorySample, trendOf } from '../domain/platform'
import { texts } from '../texts'

const width = 300
const height = 62
const margin = 11

export function MemoryTrend({
	history,
}: {
	readonly history: Loading<readonly MemorySample[]>
}) {
	const trend = history.data && trendOf(history.data)
	return (
		<Card
			title={texts.memory.title}
			aside={
				trend &&
				texts.memory.change(formatChange('memory', trend.change), trend.days)
			}
		>
			<Loadable
				source={history}
				texts={texts}
				skeleton={<Skeleton className="mx-3.5 mb-3.5 h-[82px]" />}
			>
				{(samples) =>
					trend ? (
						<div className="px-3.5 pb-3">
							<Curve samples={samples} />
							<p className="mt-1.5 flex justify-between gap-3 text-[12px] text-muted tabular-nums">
								<span>
									{texts.memory.point(
										formatDayAndMonth(trend.first.at),
										formatQuantity('memory', trend.first.used),
									)}
								</span>
								<span>
									{texts.memory.point(
										texts.memory.today,
										formatQuantity('memory', trend.last.used),
									)}
								</span>
							</p>
						</div>
					) : (
						<p className="px-3.5 pb-3 text-muted">{texts.memory.tooShort}</p>
					)
				}
			</Loadable>
		</Card>
	)
}

/** The scale follows the lowest and the highest day: the figures below give the values. */
function Curve({ samples }: { readonly samples: readonly MemorySample[] }) {
	const values = samples.map(({ used }) => used)
	const lowest = Math.min(...values)
	const range = Math.max(...values) - lowest || 1
	const line = values
		.map((value, index) => {
			const x = (index / (values.length - 1)) * width
			const y =
				height - margin - ((value - lowest) / range) * (height - 2 * margin)
			return `${x.toFixed(1)} ${y.toFixed(1)}`
		})
		.join('L')

	return (
		<svg
			viewBox={`0 0 ${width} ${height}`}
			preserveAspectRatio="none"
			className="block h-[62px] w-full"
			aria-hidden
		>
			<path
				d={`M${line}L${width} ${height}L0 ${height}Z`}
				className="fill-primary-soft"
			/>
			<path
				d={`M${line}`}
				className="fill-none stroke-2 stroke-primary"
				vectorEffect="non-scaling-stroke"
			/>
		</svg>
	)
}
