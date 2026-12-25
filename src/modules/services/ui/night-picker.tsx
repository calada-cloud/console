import { formatShortMonth } from '#/shared/domain/moment'
import { texts } from '../texts'

interface NightPickerProps {
	readonly backups: readonly Date[]
	readonly selected: Date
	readonly onSelect: (backup: Date) => void
}

export function NightPicker({ backups, selected, onSelect }: NightPickerProps) {
	return (
		<fieldset>
			<legend className="sr-only">{texts.restore.night}</legend>
			<div className="grid grid-cols-[repeat(auto-fit,minmax(52px,1fr))] gap-2">
				{backups.map((backup) => (
					<label
						key={backup.getTime()}
						className="squircle relative flex min-h-[50px] max-w-24 cursor-pointer flex-col items-center justify-center rounded-[9px] bg-surface hover:bg-rail-accent has-checked:bg-primary has-checked:text-on-primary has-focus-visible:outline-2 has-focus-visible:outline-primary has-focus-visible:outline-offset-2"
					>
						<input
							type="radio"
							name="night"
							checked={backup.getTime() === selected.getTime()}
							onChange={() => onSelect(backup)}
							className="sr-only"
						/>
						<span className="font-semibold text-[17px] tabular-nums leading-tight">
							{backup.getDate()}
						</span>{' '}
						<span className="text-[12px]">{formatShortMonth(backup)}</span>
					</label>
				))}
			</div>
		</fieldset>
	)
}
