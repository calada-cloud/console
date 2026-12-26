import { revalidateLogic, useForm } from '@tanstack/react-form'
import { useRef } from 'react'
import { displayNameProblem } from '#/shared/domain/display-name'
import { button } from './button-styles'
import { DialogActions } from './dialog'
import { focusField } from './focus-field'
import { TextInput } from './text-input'
import { texts as sharedTexts } from './texts'

/** What a mutation of react-query offers. */
interface NameChange<Named> {
	readonly error: Error | null
	readonly isPending: boolean
	reset(): void
	mutate(
		name: string,
		options: {
			readonly onSuccess: (named: Named) => void
			readonly onError: (error: Error) => void
		},
	): void
}

interface NameFormProps<Named> {
	readonly initialName?: string
	readonly field: { readonly label: string; readonly taken: string }
	readonly texts: {
		readonly submit: string
		readonly pending: string
		readonly failed: string
	}
	readonly change: NameChange<Named>
	readonly isTaken: (error: Error) => boolean
	readonly onChanged: (named: Named) => void
}

export function NameForm<Named>({
	initialName = '',
	field,
	texts: { submit, pending, failed },
	change,
	isTaken,
	onChanged,
}: NameFormProps<Named>) {
	const formElement = useRef<HTMLFormElement>(null)
	const taken = change.error !== null && isTaken(change.error)
	const focusName = () => focusField(formElement.current, 'name')

	const form = useForm({
		defaultValues: { name: initialName },
		validationLogic: revalidateLogic(),
		listeners: {
			onChange: () => {
				if (!change.isPending) change.reset()
			},
		},
		onSubmitInvalid: focusName,
		onSubmit: ({ value }) => {
			if (change.isPending) return
			change.mutate(value.name, {
				onSuccess: onChanged,
				onError: (error) => {
					if (isTaken(error)) focusName()
				},
			})
		},
	})

	return (
		<form
			ref={formElement}
			noValidate
			onSubmit={(event) => {
				event.preventDefault()
				event.stopPropagation()
				void form.handleSubmit()
			}}
		>
			<form.Field
				name="name"
				validators={{
					onDynamic: ({ value }) => {
						const problem = displayNameProblem(value)
						return problem && sharedTexts.nameProblems[problem]
					},
				}}
			>
				{({ state, name, handleChange }) => (
					<TextInput
						name={name}
						label={field.label}
						value={state.value}
						error={taken ? field.taken : state.meta.errors[0]}
						onChange={handleChange}
					/>
				)}
			</form.Field>
			<DialogActions error={change.error && !taken ? failed : undefined}>
				<form.Subscribe
					selector={({ values }) => values.name.trim() === initialName}
				>
					{(unchanged) => (
						<button
							type="submit"
							disabled={initialName !== '' && unchanged}
							aria-disabled={change.isPending}
							className={button()}
						>
							{change.isPending ? pending : submit}
						</button>
					)}
				</form.Subscribe>
			</DialogActions>
		</form>
	)
}
