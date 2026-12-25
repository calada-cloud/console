import {
	formatAmount,
	formatQuantity,
	noResources,
	type ResourceKind,
	type Resources,
	resourceKinds,
} from '#/shared/domain/resources'
import {
	addedShare,
	blockingResource,
	largestConsumers,
	missing,
	type Quota,
	remaining,
	usedShare,
} from '../domain/quota'
import { texts } from '../texts'
import { type AdjustableTeam, QuotaHelp } from './quota-help'

interface QuotaEffectProps {
	readonly quota: Quota
	readonly added: Resources
	/** What the service takes today, when it changes size. */
	readonly current?: Resources
	readonly done?: boolean
	readonly adjustableTeam: AdjustableTeam
}

export function QuotaEffect({
	quota,
	added,
	current = noResources,
	done = false,
	adjustableTeam,
}: QuotaEffectProps) {
	const blocking = done ? undefined : blockingResource(quota, added, current)

	return (
		<>
			<h2
				aria-live="polite"
				className={`font-semibold text-[18px] leading-[1.25] tracking-[-0.025em] ${blocking ? 'text-danger-ink' : ''}`}
			>
				{blocking
					? texts.effect.missing(
							formatQuantity(
								blocking,
								missing(quota, added, blocking, current),
							),
							blocking,
						)
					: remainingText(quota, added, done)}
			</h2>
			<ul className="mt-4 flex flex-col gap-3.5">
				{resourceKinds.map((kind) => (
					<ResourceEffect
						key={kind}
						quota={quota}
						added={added}
						current={current}
						kind={kind}
					/>
				))}
			</ul>
			<p className="mt-3 text-subtle leading-normal">{texts.effect.legend}</p>
			{blocking && (
				<Blocked
					quota={quota}
					kind={blocking}
					adjustableTeam={adjustableTeam}
				/>
			)}
		</>
	)
}

function remainingText(quota: Quota, added: Resources, done: boolean): string {
	const kind = added.memory > 0 ? 'memory' : 'storage'
	const left = Math.max(0, remaining(quota, kind) - added[kind])
	const text = done ? texts.effect.remains : texts.effect.willRemain
	return text(formatQuantity(kind, left), kind)
}

interface ResourceEffectProps {
	readonly quota: Quota
	readonly added: Resources
	readonly current: Resources
	readonly kind: ResourceKind
}

function ResourceEffect({ quota, added, current, kind }: ResourceEffectProps) {
	const over = missing(quota, added, kind, current) > 0
	return (
		<li>
			<div className="flex justify-between gap-3">
				<span className="font-medium">{texts.resources[kind]}</span>
				<span
					className={`tabular-nums ${over ? 'text-danger-ink' : 'text-subtle'}`}
				>
					{texts.effect.total(
						formatQuantity(kind, quota.used[kind] + added[kind]),
						formatAmount(kind, quota.limit[kind]),
					)}
				</span>
			</div>
			<div
				aria-hidden
				className="mt-1.5 flex h-2 overflow-hidden rounded-[4px] bg-surface"
			>
				<div
					className="bg-faint"
					style={{ width: `${usedShare(quota, kind) * 100}%` }}
				/>
				<div
					className={over ? 'bg-danger' : 'bg-primary'}
					style={{ width: `${addedShare(quota, added, kind) * 100}%` }}
				/>
			</div>
		</li>
	)
}

interface BlockedProps {
	readonly quota: Quota
	readonly kind: ResourceKind
	readonly adjustableTeam: AdjustableTeam
}

function Blocked({ quota, kind, adjustableTeam }: BlockedProps) {
	const largest = largestConsumers(quota, kind, 3)
	return (
		<div className="mt-4 border-track-strong border-t pt-3.5 text-soft leading-[1.55]">
			{largest.length > 0 && (
				<>
					<h3 className="font-semibold text-foreground">
						{texts.effect.largest}
					</h3>
					<p className="mt-[3px] mb-2.5">
						{largest
							.map(({ service, resources, deleted }) =>
								texts.effect.consumer(
									service,
									formatQuantity(kind, resources[kind]),
									deleted,
								),
							)
							.join(', ')}
					</p>
				</>
			)}
			<QuotaHelp
				adjustableTeam={adjustableTeam}
				otherwise={texts.effect.contact}
			/>
		</div>
	)
}
