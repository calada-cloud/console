import { Minus, Plus } from 'lucide-react'
import { useId } from 'react'
import {
	formatAmount,
	type ResourceKind,
	type Resources,
} from '#/shared/domain/resources'
import { Gauge } from '#/shared/ui/gauge'
import { type Allowance, steppedLimit } from '../domain/quota'
import { type LimitWording, texts } from '../texts'

interface LimitFieldProps {
	readonly kind: ResourceKind
	readonly allowance: Allowance
	readonly free: Resources
	readonly wording: LimitWording
	readonly text: string
	/** Missing when the text is not a number. */
	readonly wanted: number | undefined
	readonly problem: string | undefined
	readonly onChange: (text: string) => void
}

const stepButton =
	'squircle flex size-8 flex-none cursor-pointer items-center justify-center rounded-[8px] bg-surface aria-disabled:cursor-not-allowed aria-disabled:text-faint'

export function LimitField({
	kind,
	allowance,
	free,
	wording,
	text,
	wanted,
	problem,
	onChange,
}: LimitFieldProps) {
	const id = useId()
	const detailId = `${id}-detail`
	const label = texts.resources[kind]
	const used = allowance.used[kind]
	const current = wanted ?? allowance.limit[kind]
	const left = Math.max(0, current - used)

	const stepper = (direction: 1 | -1) => {
		const next = steppedLimit(allowance, free, current, kind, direction)
		const atBound = direction === 1 ? next <= current : next >= current
		const name = direction === 1 ? texts.editor.increase : texts.editor.decrease
		return (
			<button
				type="button"
				aria-label={`${name}, ${label}`}
				aria-disabled={atBound}
				className={stepButton}
				onClick={() => {
					if (!atBound) onChange(formatAmount(kind, next))
				}}
			>
				{direction === 1 ? (
					<Plus size={16} aria-hidden />
				) : (
					<Minus size={16} aria-hidden />
				)}
			</button>
		)
	}

	return (
		<div className="squircle rounded-[11px] bg-tile px-3.5 py-[13px]">
			<label htmlFor={id} className="font-medium text-[14px]">
				{label}
			</label>
			<div className="mt-1.5 mb-2.5 flex items-center justify-between gap-2">
				{stepper(-1)}
				<span className="flex min-w-0 items-baseline justify-center font-semibold text-[18px] tabular-nums tracking-[-0.02em]">
					<input
						id={id}
						inputMode="numeric"
						autoComplete="off"
						value={text}
						onChange={(event) => onChange(event.target.value)}
						aria-invalid={problem !== undefined}
						aria-describedby={detailId}
						className="field-sizing-content min-w-[2ch] max-w-[9ch] rounded-[6px] px-1 text-right hover:bg-surface focus-visible:bg-surface aria-invalid:text-danger-ink"
					/>
					{texts.editor.units[kind]}
				</span>
				{stepper(1)}
			</div>
			<Gauge
				on="tile"
				share={current === 0 ? 0 : Math.min(1, used / current)}
			/>
			<p
				id={detailId}
				aria-live="polite"
				className={`mt-2 tabular-nums ${problem ? 'text-danger-ink' : 'text-subtle'}`}
			>
				{problem ?? wording.usage(kind, used, left)}
			</p>
		</div>
	)
}
