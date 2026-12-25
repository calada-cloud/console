import {
	formatQuantity,
	isPlural,
	type ResourceKind,
	type Resources,
	resourceKinds,
} from '#/shared/domain/resources'
import { Gauge } from '#/shared/ui/gauge'
import { Section } from '#/shared/ui/section'
import { texts } from '../texts'

interface UsageProps {
	readonly reserved: Resources
	readonly measured: Resources | undefined
}

export function Usage({ reserved, measured }: UsageProps) {
	return (
		<Section title={texts.usage.title} hint={texts.usage.hint}>
			<ul className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-7">
				{resourceKinds
					.filter((kind) => reserved[kind] > 0)
					.map((kind) => (
						<ResourceUsage
							key={kind}
							kind={kind}
							reserved={reserved[kind]}
							measured={measured?.[kind]}
						/>
					))}
			</ul>
		</Section>
	)
}

interface ResourceUsageProps {
	readonly kind: ResourceKind
	readonly reserved: number
	readonly measured: number | undefined
}

function ResourceUsage({ kind, reserved, measured }: ResourceUsageProps) {
	return (
		<li>
			<span className="block text-[13px] text-muted">
				{texts.usage.resources[kind]}
			</span>{' '}
			<span
				className={`mt-1 mb-2 block tabular-nums ${measured === undefined ? 'text-[14px] text-muted leading-7' : 'font-semibold text-[20px]'}`}
			>
				{measured === undefined
					? texts.usage.unmeasured
					: formatQuantity(kind, measured)}
			</span>{' '}
			<Gauge share={Math.min(1, (measured ?? 0) / reserved)} />
			<span className="mt-1.5 block text-[13px] text-muted tabular-nums">
				{texts.usage.reserved(
					formatQuantity(kind, reserved),
					isPlural(kind, reserved),
				)}
			</span>
		</li>
	)
}
