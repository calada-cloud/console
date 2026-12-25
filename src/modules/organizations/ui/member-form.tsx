import { revalidateLogic, useForm } from '@tanstack/react-form'
import { useRef, useState } from 'react'
import { button } from '#/shared/ui/button-styles'
import { DialogActions } from '#/shared/ui/dialog'
import { focusField } from '#/shared/ui/focus-field'
import { SegmentedControl } from '#/shared/ui/segmented-control'
import { SelectInput } from '#/shared/ui/select-input'
import { AlreadyMember, type Person } from '../domain/people'
import { texts } from '../texts'

interface MemberFormProps<Role extends string> {
	readonly candidates: readonly Person[]
	readonly roles: readonly {
		readonly value: Role
		readonly label: string
		readonly rights: string
	}[]
	readonly initialRole: Role
	readonly isPending: boolean
	readonly error: Error | null
	readonly onAdd: (person: Person, role: Role) => void
}

export function MemberForm<Role extends string>({
	candidates,
	roles,
	initialRole,
	isPending,
	error,
	onAdd,
}: MemberFormProps<Role>) {
	const formElement = useRef<HTMLFormElement>(null)
	const [role, setRole] = useState(initialRole)

	const form = useForm({
		defaultValues: { person: '' },
		validationLogic: revalidateLogic(),
		onSubmitInvalid: () => focusField(formElement.current, 'person'),
		onSubmit: ({ value }) => {
			const person = candidates.find(({ id }) => id === value.person)
			if (person && !isPending) onAdd(person, role)
		},
	})

	if (candidates.length === 0) return <p>{texts.person.nobodyLeft}</p>

	return (
		<form
			ref={formElement}
			noValidate
			onSubmit={(event) => {
				event.preventDefault()
				void form.handleSubmit()
			}}
		>
			<div className="flex flex-col gap-5">
				<form.Field
					name="person"
					validators={{
						onDynamic: ({ value }) =>
							value === '' ? texts.person.missing : undefined,
					}}
				>
					{({ state, name, handleChange }) => (
						<SelectInput
							name={name}
							label={texts.person.label}
							placeholder={texts.person.placeholder}
							value={state.value}
							groups={[
								{
									label: texts.person.group,
									options: candidates.map((person) => ({
										value: person.id,
										label: person.name,
									})),
								},
							]}
							error={state.meta.errors[0]}
							onChange={handleChange}
						/>
					)}
				</form.Field>
				<div>
					<SegmentedControl
						name="role"
						label={texts.members.role}
						value={role}
						options={roles}
						onChange={setRole}
					/>
					<p aria-live="polite" className="mt-2 text-[13px] text-muted">
						{roles.find(({ value }) => value === role)?.rights}
					</p>
				</div>
			</div>
			<DialogActions error={error ? problemOf(error) : undefined}>
				<button type="submit" aria-disabled={isPending} className={button()}>
					{isPending ? texts.person.pending : texts.person.submit}
				</button>
			</DialogActions>
		</form>
	)
}

function problemOf(error: Error): string {
	return error instanceof AlreadyMember
		? texts.person.already
		: texts.person.failedToAdd
}
