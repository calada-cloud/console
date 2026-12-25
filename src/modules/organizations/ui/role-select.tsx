import { Select } from '#/shared/ui/select'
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
			<div className="max-w-[150px]">
				<Select
					size="compact"
					aria-label={texts.members.roleOf(person)}
					aria-disabled={change.isPending}
					value={role}
					groups={[
						{
							options: roles.map((value) => ({ value, label: labels[value] })),
						},
					]}
					onChange={(chosen) => {
						if (!change.isPending) onChange(chosen)
					}}
				/>
			</div>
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
