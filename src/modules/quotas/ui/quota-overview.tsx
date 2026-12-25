import {
	formatAmount,
	formatQuantity,
	isPlural,
	type ResourceKind,
	resourceKinds,
} from '#/shared/domain/resources'
import { Gauge } from '#/shared/ui/gauge'
import { Loadable, type Loading } from '#/shared/ui/loadable'
import { Section } from '#/shared/ui/section'
import { Skeleton } from '#/shared/ui/skeleton'
import { type Quota, remaining, usedShare } from '../domain/quota'
import { texts } from '../texts'

const grid = 'grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-7'

export function QuotaOverview({ quota }: { readonly quota: Loading<Quota> }) {
	return (
		<Section id="quota" {...texts.section}>
			<Loadable
				source={quota}
				texts={texts}
				skeleton={
					<div className={grid}>
						{resourceKinds.map((kind) => (
							<Skeleton key={kind} className="h-[84px]" />
						))}
					</div>
				}
			>
				{(loaded) => (
					<ul className={grid}>
						{resourceKinds.map((kind) => (
							<ResourceQuota key={kind} quota={loaded} kind={kind} />
						))}
					</ul>
				)}
			</Loadable>
		</Section>
	)
}

interface ResourceQuotaProps {
	readonly quota: Quota
	readonly kind: ResourceKind
}

function ResourceQuota({ quota, kind }: ResourceQuotaProps) {
	const left = remaining(quota, kind)
	const used = quota.used[kind]

	return (
		<li>
			<div className="text-[13px] text-muted">{texts.resources[kind]}</div>
			<div className="mt-[3px] mb-2 font-semibold text-[20px] tabular-nums tracking-[-0.03em]">
				{texts.remaining(formatQuantity(kind, left), isPlural(kind, left))}
			</div>
			<Gauge share={usedShare(quota, kind)} />
			<div className="mt-2 text-[13px] text-muted tabular-nums">
				{texts.used(
					formatQuantity(kind, used),
					isPlural(kind, used),
					formatAmount(kind, quota.limit[kind]),
				)}
			</div>
		</li>
	)
}
