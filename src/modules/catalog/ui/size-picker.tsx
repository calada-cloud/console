import { formatQuantity, type Resources } from '#/shared/domain/resources'
import { type SizeId, sizeIds } from '../domain/catalog'
import { texts } from '../texts'

interface SizePickerProps {
	readonly name: string
	readonly sizes: Readonly<Partial<Record<SizeId, Resources>>>
	readonly selected: SizeId | undefined
	readonly onSelect: (size: SizeId) => void
}

export function SizePicker({
	name,
	sizes,
	selected,
	onSelect,
}: SizePickerProps) {
	return (
		<fieldset>
			<legend className="font-semibold text-[14px]">
				{texts.configure.size}
			</legend>
			<div className="mt-2 grid grid-cols-[repeat(auto-fit,minmax(120px,1fr))] gap-2">
				{sizeIds.map((size) => {
					const resources = sizes[size]
					return (
						resources && (
							<label
								key={size}
								className="squircle relative cursor-pointer rounded-[10px] border-2 border-border bg-surface px-[13px] py-[11px] hover:border-border-strong has-checked:border-primary has-checked:bg-primary-soft has-focus-visible:outline-2 has-focus-visible:outline-primary has-focus-visible:outline-offset-2"
							>
								<input
									type="radio"
									name={name}
									value={size}
									checked={size === selected}
									onChange={() => onSelect(size)}
									className="sr-only"
								/>
								<span className="block font-semibold text-[14px]">
									{texts.configure.sizes[size]}
								</span>{' '}
								<SizeDetail resources={resources} />
							</label>
						)
					)
				})}
			</div>
		</fieldset>
	)
}

function SizeDetail({ resources }: { readonly resources: Resources }) {
	const disk = formatQuantity('storage', resources.storage)
	return (
		<span className="mt-0.5 block text-subtle leading-normal">
			{resources.memory > 0 ? (
				<>
					<span className="block">
						{texts.configure.compute(
							formatQuantity('cpu', resources.cpu),
							formatQuantity('memory', resources.memory),
						)}
					</span>{' '}
					<span className="block">{texts.configure.disk(disk)}</span>
				</>
			) : (
				disk
			)}
		</span>
	)
}
