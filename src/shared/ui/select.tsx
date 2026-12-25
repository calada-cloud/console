import { Check, ChevronDown } from 'lucide-react'
import { Popover } from 'radix-ui'
import { type KeyboardEvent, useEffect, useId, useRef, useState } from 'react'
import { menuContent, menuItem } from './menu-styles'
import { findTyped, isTyping, type Typed, type } from './typeahead'

const sizes = {
	field: 'mt-2 h-10 rounded-[9px] pr-2.5 pl-3',
	compact: 'h-8 rounded-[8px] pr-1.5 pl-2.5',
} as const

interface SelectOption<Value extends string> {
	readonly value: Value
	readonly label: string
}

export interface SelectGroup<Value extends string> {
	readonly label?: string
	readonly options: readonly SelectOption<Value>[]
}

interface SelectProps<Value extends string> {
	readonly id?: string
	/** Without an option for it, the placeholder shows. */
	readonly value: string
	readonly groups: readonly SelectGroup<Value>[]
	readonly size: keyof typeof sizes
	readonly placeholder?: string
	readonly name?: string
	readonly 'aria-label'?: string
	readonly 'aria-invalid'?: boolean
	readonly 'aria-describedby'?: string | undefined
	readonly 'aria-disabled'?: boolean
	readonly onChange: (value: Value) => void
}

/** The focus stays on the button, which points at the active option. */
export function Select<Value extends string>({
	id: givenId,
	value,
	groups,
	size,
	placeholder,
	onChange,
	...button
}: SelectProps<Value>) {
	const ownId = useId()
	const id = givenId ?? ownId
	const [open, setOpen] = useState(false)
	const [active, setActive] = useState(0)
	const activeOption = useRef<HTMLButtonElement>(null)
	const typed = useRef<Typed>({ text: '', at: 0 })

	const options = groups.flatMap((group) => group.options)
	const selected = options.findIndex((option) => option.value === value)
	const optionId = (index: number) => `${id}-${index}`

	useEffect(() => {
		if (open && active >= 0)
			activeOption.current?.scrollIntoView({ block: 'nearest' })
	}, [open, active])

	const show = (next: boolean) => {
		if (next) setActive(Math.max(selected, 0))
		setOpen(next)
	}
	const choose = (index: number) => {
		const option = options[index]
		if (option && index !== selected) onChange(option.value)
		setOpen(false)
	}
	const onKeyDown = (event: KeyboardEvent) => {
		if (event.metaKey || event.ctrlKey || event.altKey) return
		const { key, timeStamp } = event
		const last = options.length - 1
		const typing = isTyping(typed.current, timeStamp)

		if (key === 'Tab') return setOpen(false)
		if (key === 'Enter' || (key === ' ' && !typing)) {
			if (open) choose(active)
			else show(true)
		} else if (key === 'ArrowDown' || key === 'ArrowUp') {
			const step = key === 'ArrowDown' ? 1 : -1
			if (open) setActive(Math.min(Math.max(active + step, 0), last))
			else show(true)
		} else if (open && key === 'Home') setActive(0)
		else if (open && key === 'End') setActive(last)
		else if (key.length === 1) {
			typed.current = type(typed.current, key, timeStamp)
			setActive(
				findTyped(
					options.map(({ label }) => label),
					open ? active : selected,
					typed.current,
				),
			)
			setOpen(true)
		} else return
		event.preventDefault()
	}

	return (
		<Popover.Root open={open} onOpenChange={show}>
			<Popover.Trigger
				{...button}
				id={id}
				role="combobox"
				aria-haspopup="listbox"
				aria-activedescendant={open ? optionId(active) : undefined}
				onKeyDown={onKeyDown}
				onKeyUp={(event) => {
					// Firefox would click the button.
					if (event.key === ' ') event.preventDefault()
				}}
				className={`${sizes[size]} flex w-full cursor-pointer items-center gap-1.5 border border-input bg-surface text-left text-[14px] hover:border-subtle aria-invalid:border-danger`}
			>
				<span className="min-w-0 flex-1 truncate">
					{options[selected]?.label ?? (
						<span className="text-muted">{placeholder}</span>
					)}
				</span>
				<ChevronDown size={16} className="flex-none text-subtle" aria-hidden />
			</Popover.Trigger>
			<Popover.Content
				role="listbox"
				aria-labelledby={id}
				align="start"
				sideOffset={6}
				collisionPadding={8}
				onOpenAutoFocus={(event) => event.preventDefault()}
				onCloseAutoFocus={(event) => event.preventDefault()}
				onMouseDown={(event) => event.preventDefault()}
				className={`${menuContent} max-h-[min(320px,var(--radix-popover-content-available-height))] min-w-(--radix-popover-trigger-width) max-w-[calc(100vw-16px)] origin-(--radix-popover-content-transform-origin) overflow-y-auto`}
			>
				{groups
					.filter((group) => group.options.length > 0)
					.map((group) => (
						<fieldset key={group.label ?? ''} className="min-w-0">
							{group.label && (
								<legend className="px-2.5 py-1.5 text-[12px] text-muted">
									{group.label}
								</legend>
							)}
							{group.options.map((option) => {
								const index = options.indexOf(option)
								return (
									<button
										key={option.value}
										ref={index === active ? activeOption : undefined}
										id={optionId(index)}
										type="button"
										role="option"
										tabIndex={-1}
										aria-selected={index === selected}
										data-highlighted={index === active ? '' : undefined}
										onPointerMove={() => setActive(index)}
										onClick={() => choose(index)}
										className={`${menuItem} w-full scroll-mt-9 scroll-mb-1.5 text-left`}
									>
										<span className="flex-1">{option.label}</span>
										{index === selected && <Check size={16} aria-hidden />}
									</button>
								)
							})}
						</fieldset>
					))}
			</Popover.Content>
		</Popover.Root>
	)
}
