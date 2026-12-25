interface SegmentedControlProps<Value extends string> {
	readonly name: string
	readonly label: string
	/** When what stands next to the control already says it. */
	readonly hideLabel?: boolean
	readonly value: Value
	readonly options: readonly {
		readonly value: Value
		readonly label: string
	}[]
	readonly onChange: (value: Value) => void
}

export function SegmentedControl<Value extends string>({
	name,
	label,
	hideLabel = false,
	value,
	options,
	onChange,
}: SegmentedControlProps<Value>) {
	return (
		<fieldset>
			<legend
				className={hideLabel ? 'sr-only' : 'mb-2 font-semibold text-[14px]'}
			>
				{label}
			</legend>
			<div className="inline-flex flex-wrap rounded-[10px] bg-rail-accent p-[3px]">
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
