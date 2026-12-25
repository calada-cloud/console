import { useState } from 'react'
import { type SizeId, sizeIds } from '#/modules/catalog/domain/catalog'
import { useCatalog } from '#/modules/catalog/hooks/use-catalog'
import { texts as catalogTexts } from '#/modules/catalog/texts'
import { SizePicker } from '#/modules/catalog/ui/size-picker'
import { blockingResource, withoutService } from '#/modules/quotas/domain/quota'
import { decide } from '#/modules/quotas/domain/rules'
import { useAdjustableTeam } from '#/modules/quotas/hooks/use-adjustable-team'
import { useQuota, useRules } from '#/modules/quotas/hooks/use-quota'
import { texts as quotaTexts } from '#/modules/quotas/texts'
import { MaximumNotice } from '#/modules/quotas/ui/maximum-notice'
import { QuotaEffect } from '#/modules/quotas/ui/quota-effect'
import type { Project } from '#/modules/session/domain/session'
import { formatQuantity, type Resources } from '#/shared/domain/resources'
import { button } from '#/shared/ui/button-styles'
import { Dialog, DialogActions } from '#/shared/ui/dialog'
import { Loadable } from '#/shared/ui/loadable'
import { Skeleton } from '#/shared/ui/skeleton'
import { isSameSize, resizedTo } from '../domain/resize'
import type { Service } from '../domain/service'
import { useResizeService } from '../hooks/use-service-changes'
import { changeProblem } from '../problems'
import { texts } from '../texts'

interface ResizeServiceProps {
	readonly project: Project
	readonly service: Service
}

export function ResizeService({ project, service }: ResizeServiceProps) {
	const [resized, setResized] = useState(false)
	const { name, resources } = service

	return (
		<div>
			<Dialog
				trigger={
					<button type="button" className={button({ intent: 'secondary' })}>
						{texts.resize.open}
					</button>
				}
				title={texts.resize.title(name)}
				description={
					<>
						{texts.resize.current(describeSize(resources))}
						{resources.storage > 0 && ` ${texts.resize.diskOnlyGrows}`}
					</>
				}
			>
				{(close) => (
					<ResizeForm
						project={project}
						service={service}
						onResized={() => {
							setResized(true)
							close()
						}}
					/>
				)}
			</Dialog>
			<p role="status" className="sr-only">
				{resized && texts.resize.done}
			</p>
		</div>
	)
}

interface ResizeFormProps extends ResizeServiceProps {
	readonly onResized: () => void
}

function ResizeForm({ project, service, onResized }: ResizeFormProps) {
	const { name, kind, resources: current } = service
	const catalog = useCatalog()
	const quota = useQuota(project.team.id)
	const rules = useRules(project.team.id)
	const adjustableTeam = useAdjustableTeam(project)
	const resize = useResizeService(project, name)
	const [selected, setSelected] = useState<SizeId>()

	const entry = catalog.data?.find(
		(candidate) =>
			candidate.availability === 'available' && candidate.id === kind,
	)
	const sizes =
		entry?.availability === 'available'
			? otherSizes(current, entry.sizes)
			: undefined
	const size = selected && sizes?.[selected]
	const available = quota.data && withoutService(quota.data, project.id, name)
	const overQuota =
		size !== undefined &&
		available !== undefined &&
		blockingResource(available, size, current) !== undefined
	const decision = size && rules.data && decide(rules.data, kind, size, current)
	const overMaximum =
		decision?.outcome === 'over-maximum' ? decision.maximum : undefined
	const blocked = overQuota || overMaximum !== undefined

	return (
		<form
			onSubmit={(event) => {
				event.preventDefault()
				if (size && !resize.isPending)
					resize.mutate(size, { onSuccess: onResized })
			}}
		>
			<Loadable
				source={{ ...catalog, data: sizes }}
				texts={catalogTexts.catalog}
				skeleton={<Skeleton className="h-[110px]" />}
			>
				{(loaded) =>
					Object.keys(loaded).length > 0 ? (
						<SizePicker
							name="size"
							sizes={loaded}
							selected={selected}
							onSelect={(id) => {
								setSelected(id)
								if (!resize.isPending) resize.reset()
							}}
						/>
					) : (
						<p>{texts.resize.largest}</p>
					)
				}
			</Loadable>
			{size && (
				<section
					aria-label={quotaTexts.effect.title}
					className="squircle mt-5 rounded-[14px] bg-tile p-4 text-[13px]"
				>
					<Loadable
						source={{ ...quota, data: available }}
						texts={quotaTexts}
						skeleton={<Skeleton className="h-[184px]" />}
					>
						{(loaded) => (
							<QuotaEffect
								quota={loaded}
								added={size}
								current={current}
								adjustableTeam={adjustableTeam}
							/>
						)}
					</Loadable>
					{overMaximum && (
						<MaximumNotice
							kind={kind}
							maximum={overMaximum}
							adjustableTeam={adjustableTeam}
						/>
					)}
				</section>
			)}
			<DialogActions
				error={
					resize.error
						? changeProblem(resize.error, texts.resize.unchanged)
						: undefined
				}
			>
				<button
					type="submit"
					disabled={!size || blocked}
					aria-disabled={!size || blocked || resize.isPending}
					className={button()}
				>
					{submitText({
						overQuota,
						overMaximum: overMaximum !== undefined,
						pending: resize.isPending,
					})}
				</button>
			</DialogActions>
		</form>
	)
}

function otherSizes(
	current: Resources,
	sizes: Readonly<Record<SizeId, Resources>>,
): Readonly<Partial<Record<SizeId, Resources>>> {
	return Object.fromEntries(
		sizeIds
			.map((id) => [id, resizedTo(current, sizes[id])] as const)
			.filter(([, size]) => !isSameSize(current, size)),
	)
}

function describeSize({ cpu, memory, storage }: Resources): string {
	const compute = catalogTexts.configure.compute(
		formatQuantity('cpu', cpu),
		formatQuantity('memory', memory),
	)
	const disk = catalogTexts.configure.disk(formatQuantity('storage', storage))
	if (memory === 0) return disk
	return storage > 0 ? `${compute}, ${disk}` : compute
}

interface SubmitState {
	readonly overQuota: boolean
	readonly overMaximum: boolean
	readonly pending: boolean
}

function submitText({ overQuota, overMaximum, pending }: SubmitState): string {
	if (overQuota) return texts.quotaBlocked
	if (overMaximum) return texts.maximumBlocked
	return pending ? texts.resize.pending : texts.resize.submit
}
