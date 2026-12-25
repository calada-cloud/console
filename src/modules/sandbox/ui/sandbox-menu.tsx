import { Check } from 'lucide-react'
import { DropdownMenu } from 'radix-ui'
import type { ReactNode } from 'react'
import { menuContent, menuItem } from '#/shared/ui/menu-styles'
import {
	type NetworkMode,
	networkModes,
	type SandboxState,
} from '../domain/sandbox.port'
import { texts } from '../texts'

interface SandboxMenuProps {
	readonly state: SandboxState
	readonly onSignInAs: (accountId: string) => void
	readonly onSetNetwork: (mode: NetworkMode) => void
	readonly children: ReactNode
}

export function SandboxMenu({
	state,
	onSignInAs,
	onSetNetwork,
	children,
}: SandboxMenuProps) {
	return (
		<DropdownMenu.Root modal={false}>
			<DropdownMenu.Trigger asChild>{children}</DropdownMenu.Trigger>

			<DropdownMenu.Content
				className={`${menuContent} w-[232px] origin-(--radix-dropdown-menu-content-transform-origin)`}
				align="end"
				sideOffset={6}
			>
				<DropdownMenu.Label className="px-2.5 py-1.5 text-[12px] text-muted">
					{texts.account}
				</DropdownMenu.Label>
				<DropdownMenu.RadioGroup value={state.accountId}>
					{state.accounts.map((account) => (
						<Choice
							key={account.id}
							value={account.id}
							onSelect={() => onSignInAs(account.id)}
						>
							{account.name}
						</Choice>
					))}
				</DropdownMenu.RadioGroup>
				<DropdownMenu.Separator className="my-1.5 h-px bg-border" />
				<DropdownMenu.Label className="px-2.5 py-1.5 text-[12px] text-muted">
					{texts.network}
				</DropdownMenu.Label>
				<DropdownMenu.RadioGroup value={state.network}>
					{networkModes.map((mode) => (
						<Choice key={mode} value={mode} onSelect={() => onSetNetwork(mode)}>
							{texts.networkModes[mode]}
						</Choice>
					))}
				</DropdownMenu.RadioGroup>
			</DropdownMenu.Content>
		</DropdownMenu.Root>
	)
}

interface ChoiceProps {
	readonly value: string
	readonly onSelect: () => void
	readonly children: ReactNode
}

function Choice({ value, onSelect, children }: ChoiceProps) {
	return (
		<DropdownMenu.RadioItem
			value={value}
			onSelect={onSelect}
			className={menuItem}
		>
			<span className="flex-1">{children}</span>
			<DropdownMenu.ItemIndicator>
				<Check size={16} aria-hidden />
			</DropdownMenu.ItemIndicator>
		</DropdownMenu.RadioItem>
	)
}
