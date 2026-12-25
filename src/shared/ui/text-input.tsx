import { useId } from 'react'

interface TextInputProps {
	readonly name: string
	readonly label: string
	readonly value: string
	readonly hint?: string
	readonly error: string | undefined
	readonly onChange: (value: string) => void
}

export function TextInput({
	name,
	label,
	value,
	hint,
	error,
	onChange,
}: TextInputProps) {
	const id = useId()
	const hintId = `${id}-hint`
	const errorId = `${id}-error`
	const describedBy = [hint && hintId, error && errorId]
		.filter(Boolean)
		.join(' ')

	return (
		<div>
			<label htmlFor={id} className="block font-semibold text-[14px]">
				{label}
			</label>
			{hint && (
				<p id={hintId} className="mt-0.5 text-[13px] text-muted">
					{hint}
				</p>
			)}
			<input
				id={id}
				name={name}
				value={value}
				onChange={(event) => onChange(event.target.value)}
				autoComplete="off"
				autoCapitalize="none"
				spellCheck={false}
				aria-invalid={error !== undefined}
				aria-describedby={describedBy || undefined}
				className="mt-2 h-10 w-full rounded-[9px] border border-input bg-surface px-3 text-[14px] aria-invalid:border-danger"
			/>
			{error && (
				<p id={errorId} className="mt-1.5 text-[13px] text-danger-ink">
					{error}
				</p>
			)}
		</div>
	)
}
