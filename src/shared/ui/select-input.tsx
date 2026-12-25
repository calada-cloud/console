import { useId } from 'react'

interface SelectInputProps {
	readonly name: string
	readonly label: string
	readonly placeholder: string
	readonly value: string
	readonly groups: readonly {
		readonly label: string
		readonly options: readonly {
			readonly value: string
			readonly label: string
		}[]
	}[]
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
			<select
				id={id}
				name={name}
				value={value}
				onChange={(event) => onChange(event.target.value)}
				aria-invalid={error !== undefined}
				aria-describedby={error && errorId}
				className="mt-2 h-10 w-full rounded-[9px] border border-input bg-surface px-2.5 text-[14px] aria-invalid:border-danger"
			>
				<option value="" disabled>
					{placeholder}
				</option>
				{groups
					.filter(({ options }) => options.length > 0)
					.map((group) => (
						<optgroup key={group.label} label={group.label}>
							{group.options.map((option) => (
								<option key={option.value} value={option.value}>
									{option.label}
								</option>
							))}
						</optgroup>
					))}
			</select>
			{error && (
				<p id={errorId} className="mt-1.5 text-[13px] text-danger-ink">
					{error}
				</p>
			)}
		</div>
	)
}
