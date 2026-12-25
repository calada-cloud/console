import { revalidateLogic, useForm } from '@tanstack/react-form'
import type { UseMutationResult } from '@tanstack/react-query'
import { useRef } from 'react'
import { displayNameProblem } from '#/shared/domain/display-name'
import { button } from '#/shared/ui/button-styles'
import { DialogActions } from '#/shared/ui/dialog'
import { focusField } from '#/shared/ui/focus-field'
import { TextInput } from '#/shared/ui/text-input'
import { texts as sharedTexts } from '#/shared/ui/texts'
import {
	type OrganizationDetails,
	OrganizationNameTaken,
} from '../domain/organization'
import { texts } from '../texts'

interface OrganizationNameFormProps {
	readonly initialName: string
	readonly texts: {
		readonly submit: string
		readonly pending: string
		readonly failed: string
	}
	readonly change: UseMutationResult<OrganizationDetails, Error, string>
	readonly onChanged: (organization: OrganizationDetails) => void
}

export function OrganizationNameForm({
	initialName,
	texts: { submit, pending, failed },
	change,
	onChanged,
}: OrganizationNameFormProps) {
	const formElement = useRef<HTMLFormElement>(null)
	const isTaken = change.error instanceof OrganizationNameTaken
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
					if (error instanceof OrganizationNameTaken) focusName()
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
						label={texts.name.label}
						value={state.value}
						error={isTaken ? texts.name.taken : state.meta.errors[0]}
						onChange={handleChange}
					/>
				)}
			</form.Field>
			<DialogActions error={change.error && !isTaken ? failed : undefined}>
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
