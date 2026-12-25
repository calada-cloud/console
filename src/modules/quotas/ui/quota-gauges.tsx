import { type ResourceKind, resourceKinds } from '#/shared/domain/resources'
import { Gauge } from '#/shared/ui/gauge'
import { Skeleton } from '#/shared/ui/skeleton'
import { type Allowance, usedShare } from '../domain/quota'
import { texts } from '../texts'

const grid = 'grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-7'

interface QuotaGaugesProps {
	readonly allowance: Allowance
	readonly left: (kind: ResourceKind) => string
	readonly taken: (kind: ResourceKind) => string
}

export function QuotaGauges({ allowance, left, taken }: QuotaGaugesProps) {
	return (
		<ul className={grid}>
			{resourceKinds.map((kind) => (
				<li key={kind}>
					<div className="text-[13px] text-muted">{texts.resources[kind]}</div>
					<div className="mt-[3px] mb-2 font-semibold text-[20px] tabular-nums tracking-[-0.03em]">
						{left(kind)}
					</div>
					<Gauge share={usedShare(allowance, kind)} />
					<div className="mt-2 text-[13px] text-muted tabular-nums">
						{taken(kind)}
					</div>
				</li>
			))}
		</ul>
	)
}

export function QuotaGaugesSkeleton() {
	return (
		<div className={grid}>
			{resourceKinds.map((kind) => (
				<Skeleton key={kind} className="h-[84px]" />
			))}
		</div>
	)
}
