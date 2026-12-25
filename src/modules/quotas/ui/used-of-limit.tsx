import { formatAmount, type ResourceKind } from '#/shared/domain/resources'
import { Gauge } from '#/shared/ui/gauge'

interface UsedOfLimitProps {
	readonly kind: ResourceKind
	readonly used: number
	readonly limit: number
	readonly attention?: boolean
}

export function UsedOfLimit({
	kind,
	used,
	limit,
	attention = false,
}: UsedOfLimitProps) {
	return (
		<>
			<div className="mb-1 whitespace-nowrap tabular-nums">
				{formatAmount(kind, used)}{' '}
				<span className="text-muted">/ {formatAmount(kind, limit)}</span>
			</div>
			<Gauge
				share={limit === 0 ? 0 : Math.min(1, used / limit)}
				attention={attention}
			/>
		</>
	)
}
