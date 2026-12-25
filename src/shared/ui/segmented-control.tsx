interface SegmentedControlProps {
	readonly name: string
	readonly label: string
	readonly value: string
	readonly options: readonly {
		readonly value: string
		readonly label: string
	}[]
	readonly onChange: (value: string) => void
}

export function SegmentedControl({
	name,
	label,
	value,
	options,
	onChange,
}: SegmentedControlProps) {
	return (
		<fieldset>
			<legend className="font-semibold text-[14px]">{label}</legend>
			<div className="mt-2 inline-flex flex-wrap rounded-[10px] bg-rail-accent p-[3px]">
				{options.map((option) => (
					<label
						key={option.value}
						className="relative flex min-h-[34px] cursor-pointer items-center rounded-[8px] px-3.5 font-medium has-checked:bg-segment has-checked:shadow-segment has-focus-visible:outline-2 has-focus-visible:outline-primary has-focus-visible:outline-offset-2"
					>
						<input
							type="radio"
							name={name}
							value={option.value}
							checked={option.value === value}
							onChange={() => onChange(option.value)}
							className="sr-only"
						/>
						{option.label}
					</label>
				))}
			</div>
		</fieldset>
	)
}
