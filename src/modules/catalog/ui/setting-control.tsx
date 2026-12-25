import { formatUtcHour } from '#/shared/domain/moment'
import { SegmentedControl } from '#/shared/ui/segmented-control'
import { Switch } from '#/shared/ui/switch'
import { TextInput } from '#/shared/ui/text-input'
import type { CatalogField, ToggleField } from '../domain/catalog'
import { texts } from '../texts'

interface SettingControlProps {
	readonly name: string
	readonly field: CatalogField
	readonly value: string | boolean
	readonly error: string | undefined
	readonly now: Date
	readonly onChange: (value: string | boolean) => void
}

export function SettingControl({
	name,
	field,
	value,
	error,
	now,
	onChange,
}: SettingControlProps) {
	switch (field.type) {
		case 'choice':
			return (
				<SegmentedControl
					name={name}
					label={field.label}
					value={String(value)}
					options={field.options}
					onChange={onChange}
				/>
			)
		case 'text':
			return (
				<TextInput
					name={name}
					label={field.label}
					hint={texts.configure.example(field.example)}
					value={String(value)}
					error={error}
					onChange={onChange}
				/>
			)
		case 'toggle':
			return (
				<Switch
					name={name}
					label={field.label}
					hint={hintOf(field, now)}
					checked={value === true}
					onChange={onChange}
				/>
			)
	}
}

function hintOf({ hint, dailyAtUtcHour }: ToggleField, now: Date): string {
	return dailyAtUtcHour === undefined
		? hint
		: texts.configure.dailyAt(formatUtcHour(dailyAtUtcHour, now), hint)
}
