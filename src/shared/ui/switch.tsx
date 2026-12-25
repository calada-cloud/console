import { Switch as RadixSwitch } from 'radix-ui'
import { useId } from 'react'

interface SwitchProps {
	readonly name: string
	readonly label: string
	readonly hint: string
	readonly checked: boolean
	readonly onChange: (checked: boolean) => void
}

export function Switch({ name, label, hint, checked, onChange }: SwitchProps) {
	const id = useId()
	return (
		<label
			htmlFor={id}
			className="flex min-h-12 cursor-pointer items-center justify-between gap-4"
		>
			<span>
				<span id={`${id}-label`} className="block font-semibold text-[14px]">
					{label}
				</span>
				<span id={`${id}-hint`} className="mt-0.5 block text-muted">
					{hint}
				</span>
			</span>
			<RadixSwitch.Root
				id={id}
				name={name}
				checked={checked}
				onCheckedChange={onChange}
				aria-labelledby={`${id}-label`}
				aria-describedby={`${id}-hint`}
				className="flex h-[22px] w-[38px] flex-none cursor-pointer rounded-[11px] bg-input p-[3px] data-[state=checked]:bg-primary"
			>
				<RadixSwitch.Thumb className="size-4 rounded-full bg-surface transition-transform data-[state=checked]:translate-x-4" />
			</RadixSwitch.Root>
		</label>
	)
}
