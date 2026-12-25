import {
	type Distribution,
	distributionOf,
	type OrganizationQuota,
} from '#/modules/quotas/domain/quota'
import {
	formatAmount,
	formatQuantity,
	type ResourceKind,
	type Resources,
	resourceKinds,
} from '#/shared/domain/resources'
import { Card } from '#/shared/ui/card'
import { Loadable, type Loading } from '#/shared/ui/loadable'
import { Skeleton } from '#/shared/ui/skeleton'
import { texts } from '../texts'

const grid =
	'grid grid-cols-[repeat(auto-fit,minmax(min(100%,270px),1fr))] gap-3'

const parts = [
	{ id: 'used', color: 'bg-foreground' },
	{ id: 'granted', color: 'bg-primary' },
	{ id: 'free', color: 'bg-track-strong' },
] as const satisfies readonly {
	readonly id: keyof Distribution
	readonly color: string
}[]

interface CapacityCardsProps {
	readonly source: Loading<{
		readonly capacity: Resources
		readonly organizations: readonly OrganizationQuota[]
	}>
}

export function CapacityCards({ source }: CapacityCardsProps) {
	return (
		<Loadable
			source={source}
			texts={texts.capacity}
			skeleton={
				<div className={grid}>
					{resourceKinds.map((kind) => (
						<Skeleton key={kind} className="h-[108px]" />
					))}
				</div>
			}
		>
			{({ capacity, organizations }) => {
				const distribution = distributionOf(capacity, organizations)
				return (
					<div className={grid}>
						{resourceKinds.map((kind) => (
							<CapacityCard
								key={kind}
								kind={kind}
								total={capacity[kind]}
								distribution={distribution}
							/>
						))}
					</div>
				)
			}}
		</Loadable>
	)
}

interface CapacityCardProps {
	readonly kind: ResourceKind
	readonly total: number
	readonly distribution: Distribution
}

function CapacityCard({ kind, total, distribution }: CapacityCardProps) {
	return (
		<Card
			title={texts.capacity.resources[kind]}
			aside={texts.capacity.total(formatQuantity(kind, total))}
		>
			<div className="px-3.5 pb-3">
				<div
					aria-hidden
					className="flex h-2 gap-0.5 overflow-hidden rounded-[4px]"
				>
					{parts.map(({ id, color }) => (
						<div
							key={id}
							className={color}
							style={{ flexGrow: distribution[id][kind] }}
						/>
					))}
				</div>
				<dl className="mt-2 grid grid-cols-3 gap-2">
					{parts.map(({ id, color }) => (
						<div key={id} className="flex flex-col-reverse">
							<dt className="flex items-center gap-1.5 text-[12px] text-muted">
								<span
									aria-hidden
									className={`size-[7px] flex-none rounded-[2px] ${color}`}
								/>
								{texts.capacity[id]}
							</dt>
							<dd className="font-semibold text-[17px] tabular-nums tracking-[-0.02em]">
								{formatAmount(kind, distribution[id][kind])}
							</dd>
						</div>
					))}
				</dl>
			</div>
		</Card>
	)
}
