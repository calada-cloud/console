import { revalidateLogic, useForm } from '@tanstack/react-form'
import { type ReactNode, useRef } from 'react'
import { displayNameProblem } from '#/shared/domain/display-name'
import { button } from '#/shared/ui/button-styles'
import { Dialog, DialogActions } from '#/shared/ui/dialog'
import { focusField } from '#/shared/ui/focus-field'
import { TextInput } from '#/shared/ui/text-input'
import { texts as sharedTexts } from '#/shared/ui/texts'
import {
	type Organization,
	OrganizationNameTaken,
} from '../domain/organization'
import { useCreateOrganization } from '../hooks/use-organizations'
import { texts } from '../texts'

interface CreateOrganizationProps {
	readonly trigger: ReactNode
	readonly onCreated: (organization: Organization) => void
}

export function CreateOrganization({
	trigger,
	onCreated,
}: CreateOrganizationProps) {
	return (
		<Dialog
			trigger={trigger}
			title={texts.create.title}
			description={texts.create.description}
		>
			{(close) => (
				<CreateOrganizationForm
					onCreated={(organization) => {
						close()
						onCreated(organization)
					}}
				/>
			)}
		</Dialog>
	)
}

function CreateOrganizationForm({
	onCreated,
}: Pick<CreateOrganizationProps, 'onCreated'>) {
	const formElement = useRef<HTMLFormElement>(null)
	const create = useCreateOrganization()
	const isTaken = create.error instanceof OrganizationNameTaken
	const focusName = () => focusField(formElement.current, 'name')

	const form = useForm({
		defaultValues: { name: '' },
		validationLogic: revalidateLogic(),
		listeners: {
			onChange: () => {
				if (!create.isPending) create.reset()
			},
		},
		onSubmitInvalid: focusName,
		onSubmit: ({ value }) => {
			if (create.isPending) return
			create.mutate(value.name, {
				onSuccess: onCreated,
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
						label={texts.create.name}
						value={state.value}
						error={isTaken ? texts.create.taken : state.meta.errors[0]}
						onChange={handleChange}
					/>
				)}
			</form.Field>
			<DialogActions
				error={create.error && !isTaken ? texts.create.failed : undefined}
			>
				<button
					type="submit"
					aria-disabled={create.isPending}
					className={button()}
				>
					{create.isPending ? texts.create.pending : texts.create.submit}
				</button>
			</DialogActions>
		</form>
	)
}
