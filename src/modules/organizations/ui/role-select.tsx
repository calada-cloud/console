import { texts } from '../texts'

interface RoleSelectProps<Role extends string> {
	readonly person: string
	readonly role: Role
	readonly roles: readonly Role[]
	readonly labels: Readonly<Record<Role, string>>
	readonly change: {
		readonly isPending: boolean
		readonly isSuccess: boolean
		readonly isError: boolean
	}
	readonly onChange: (role: Role) => void
}

export function RoleSelect<Role extends string>({
	person,
	role,
	roles,
	labels,
	change,
	onChange,
}: RoleSelectProps<Role>) {
	return (
		<>
			<select
				aria-label={texts.members.roleOf(person)}
				value={role}
				aria-disabled={change.isPending}
				onChange={(event) => {
					const chosen = roles.find(
						(candidate) => candidate === event.target.value,
					)
					if (chosen && !change.isPending) onChange(chosen)
				}}
				className="h-8 w-full max-w-[150px] rounded-[8px] border border-input bg-surface px-1.5"
			>
				{roles.map((candidate) => (
					<option key={candidate} value={candidate}>
						{labels[candidate]}
					</option>
				))}
			</select>
			<span role="status" className="sr-only">
				{change.isSuccess && texts.members.roleChanged(person, labels[role])}
			</span>
			{change.isError && (
				<p role="alert" className="mt-1 text-[13px] text-danger-ink">
					{texts.members.roleUnchanged}
				</p>
			)}
		</>
	)
}
