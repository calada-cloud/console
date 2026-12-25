import { useId, useRef, useState } from 'react'
import type { TeamId } from '#/shared/domain/identifiers'
import {
	formatAmount,
	formatQuantity,
	parseAmount,
	type ResourceKind,
	type Resources,
	resourceKinds,
	roundUp,
} from '#/shared/domain/resources'
import { button } from '#/shared/ui/button-styles'
import { texts as sharedTexts } from '#/shared/ui/texts'
import { LimitRefused, limitProblem, type Quota } from '../domain/quota'
import { useSetLimit } from '../hooks/use-quota-changes'
import { texts } from '../texts'
import { LimitField } from '../ui/limit-field'

interface QuotaEditorProps {
	readonly team: TeamId
	readonly quota: Quota
	/** What the platform can still distribute. */
	readonly free: Resources
}

type Draft = Readonly<Partial<Record<ResourceKind, string>>>

/** Nothing changes before « Enregistrer »: one decision, one entry in the journal. */
export function QuotaEditor({ team, quota, free }: QuotaEditorProps) {
	const titleId = useId()
	const fields = useRef<HTMLFieldSetElement>(null)
	const setLimit = useSetLimit(team)
	const [draft, setDraft] = useState<Draft>({})

	const wantedOf = (kind: ResourceKind) => {
		const text = draft[kind]
		return text === undefined ? quota.limit[kind] : parseAmount(kind, text)
	}
	const problemOf = (kind: ResourceKind) => {
		const wanted = wantedOf(kind)
		if (wanted === undefined) return texts.editor.problems['not-a-number']()
		const problem = limitProblem(quota, free, wanted, kind)
		return (
			problem &&
			texts.editor.problems[problem](
				formatQuantity(kind, roundUp(kind, quota.used[kind])),
				formatQuantity(kind, quota.limit[kind] + free[kind]),
			)
		)
	}
	const change = (kind: ResourceKind, text: string) => {
		setDraft((current) => ({ ...current, [kind]: text }))
		if (!setLimit.isPending) setLimit.reset()
	}
	const leaveEditing = () => {
		setDraft({})
		fields.current?.focus()
	}

	const changed = resourceKinds.some(
		(kind) => wantedOf(kind) !== quota.limit[kind],
	)
	const blocked = resourceKinds.some((kind) => problemOf(kind) !== undefined)
	const save = () => {
		const memory = wantedOf('memory')
		const cpu = wantedOf('cpu')
		const storage = wantedOf('storage')
		if (
			!changed ||
			blocked ||
			setLimit.isPending ||
			memory === undefined ||
			cpu === undefined ||
			storage === undefined
		)
			return
		setLimit.mutate({ memory, cpu, storage }, { onSuccess: leaveEditing })
	}

	return (
		<form
			noValidate
			onSubmit={(event) => {
				event.preventDefault()
				save()
			}}
		>
			<fieldset
				ref={fields}
				tabIndex={-1}
				aria-labelledby={titleId}
				className="outline-none"
			>
				<legend id={titleId} className="sr-only">
					{texts.editor.title}
				</legend>
				<div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,240px),1fr))] gap-3">
					{resourceKinds.map((kind) => (
						<LimitField
							key={kind}
							kind={kind}
							quota={quota}
							free={free}
							text={draft[kind] ?? formatAmount(kind, quota.limit[kind])}
							wanted={wantedOf(kind)}
							problem={problemOf(kind)}
							onChange={(text) => change(kind, text)}
						/>
					))}
				</div>
			</fieldset>
			{changed && (
				<div className="mt-3 flex flex-wrap gap-2">
					<button
						type="submit"
						disabled={blocked}
						aria-disabled={blocked || setLimit.isPending}
						className={button()}
					>
						{setLimit.isPending ? texts.editor.pending : texts.editor.submit}
					</button>
					<button
						type="button"
						className={button({ intent: 'secondary' })}
						onClick={() => {
							setLimit.reset()
							leaveEditing()
						}}
					>
						{sharedTexts.cancel}
					</button>
				</div>
			)}
			{setLimit.error && (
				<p role="alert" className="mt-3 text-[14px] text-danger-ink">
					{setLimit.error instanceof LimitRefused
						? texts.editor.refused
						: texts.editor.unchanged}
				</p>
			)}
			<p role="status" className="sr-only">
				{setLimit.isSuccess && !changed && texts.editor.done}
			</p>
		</form>
	)
}
