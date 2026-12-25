import { useId } from 'react'
import { Select, type SelectGroup } from './select'

interface SelectInputProps {
	readonly name: string
	readonly label: string
	readonly placeholder: string
	readonly value: string
	readonly groups: readonly SelectGroup<string>[]
	readonly error: string | undefined
	readonly onChange: (value: string) => void
}

export function SelectInput({
	name,
	label,
	placeholder,
	value,
	groups,
	error,
	onChange,
}: SelectInputProps) {
	const id = useId()
	const errorId = `${id}-error`

	return (
		<div>
			<label htmlFor={id} className="block font-semibold text-[14px]">
				{label}
			</label>
			<Select
				id={id}
				name={name}
				size="field"
				placeholder={placeholder}
				value={value}
				groups={groups}
				aria-invalid={error !== undefined}
				aria-describedby={error && errorId}
				onChange={onChange}
			/>
			{error && (
				<p id={errorId} className="mt-1.5 text-[13px] text-danger-ink">
					{error}
				</p>
			)}
		</div>
	)
}
