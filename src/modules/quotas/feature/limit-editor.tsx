import { useId, useRef, useState } from 'react'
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
import { type Allowance, LimitRefused, limitProblem } from '../domain/quota'
import type { SetLimit } from '../hooks/use-quota-changes'
import { type LimitWording, texts } from '../texts'
import { LimitField } from '../ui/limit-field'

interface LimitEditorProps {
	readonly allowance: Allowance
	/** What can still be added to the limit. */
	readonly free: Resources
	readonly wording: LimitWording
	readonly setLimit: SetLimit
}

type Draft = Readonly<Partial<Record<ResourceKind, string>>>

/** Nothing changes before « Enregistrer »: one decision, one entry in the journal. */
export function LimitEditor({
	allowance,
	free,
	wording,
	setLimit,
}: LimitEditorProps) {
	const titleId = useId()
	const fields = useRef<HTMLFieldSetElement>(null)
	const [draft, setDraft] = useState<Draft>({})

	const wantedOf = (kind: ResourceKind) => {
		const text = draft[kind]
		return text === undefined ? allowance.limit[kind] : parseAmount(kind, text)
	}
	const problemOf = (kind: ResourceKind) => {
		const wanted = wantedOf(kind)
		if (wanted === undefined) return texts.editor.notANumber
		const problem = limitProblem(allowance, free, wanted, kind)
		const bound =
			problem === 'below-usage'
				? roundUp(kind, allowance.used[kind])
				: allowance.limit[kind] + free[kind]
		return problem && wording.problems[problem](formatQuantity(kind, bound))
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
		(kind) => wantedOf(kind) !== allowance.limit[kind],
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
							allowance={allowance}
							free={free}
							wording={wording}
							text={draft[kind] ?? formatAmount(kind, allowance.limit[kind])}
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
