import { revalidateLogic, useForm } from '@tanstack/react-form'
import { useRef } from 'react'
import type { Organization } from '#/modules/organizations/domain/organization'
import type { Person } from '#/modules/organizations/domain/people'
import { usePeople } from '#/modules/organizations/hooks/use-organizations'
import { texts as organizationTexts } from '#/modules/organizations/texts'
import { displayNameProblem } from '#/shared/domain/display-name'
import { button } from '#/shared/ui/button-styles'
import { Dialog, DialogActions } from '#/shared/ui/dialog'
import { focusField } from '#/shared/ui/focus-field'
import { Loadable } from '#/shared/ui/loadable'
import { SelectInput } from '#/shared/ui/select-input'
import { Skeleton } from '#/shared/ui/skeleton'
import { TextInput } from '#/shared/ui/text-input'
import { texts as sharedTexts } from '#/shared/ui/texts'
import { type NamedField, TeamNameTaken } from '../domain/create-team'
import type { Team } from '../domain/team'
import { useCreateTeam } from '../hooks/use-teams'
import { texts } from '../texts'

interface CreateTeamProps {
	readonly organization: Organization
	readonly onCreated: (team: Team) => void
}

export function CreateTeam({ organization, onCreated }: CreateTeamProps) {
	const people = usePeople()

	return (
		<Dialog
			trigger={
				<button type="button" className={button()}>
					{texts.create.open}
				</button>
			}
			title={texts.create.title(organization.name)}
			description={texts.create.description}
		>
			{(close) => (
				<Loadable
					source={people}
					texts={organizationTexts.person}
					skeleton={<Skeleton className="h-[240px]" />}
				>
					{(loaded) => (
						<CreateTeamForm
							people={loaded}
							organization={organization}
							onCreated={(team) => {
								close()
								onCreated(team)
							}}
						/>
					)}
				</Loadable>
			)}
		</Dialog>
	)
}

interface CreateTeamFormProps extends CreateTeamProps {
	readonly people: readonly Person[]
}

function CreateTeamForm({
	people,
	organization,
	onCreated,
}: CreateTeamFormProps) {
	const formElement = useRef<HTMLFormElement>(null)
	const create = useCreateTeam(organization.id)
	const { fields } = texts.create
	const takenField =
		create.error instanceof TeamNameTaken ? create.error.field : undefined
	const nameError = (field: NamedField, problem: string | undefined) =>
		takenField === field ? texts.create.taken[field] : problem

	const form = useForm({
		defaultValues: {
			team: '',
			project: '',
			owner: '',
		},
		validationLogic: revalidateLogic(),
		listeners: {
			onChange: () => {
				if (!create.isPending) create.reset()
			},
		},
		onSubmitInvalid: ({ formApi }) => {
			const [invalid] = Object.keys(formApi.getAllErrors().fields)
			if (invalid) focusField(formElement.current, invalid)
		},
		onSubmit: ({ value }) => {
			if (create.isPending) return
			create.mutate(
				{
					name: value.team,
					project: value.project,
					owner: value.owner,
				},
				{
					onSuccess: onCreated,
					onError: (error) => {
						if (error instanceof TeamNameTaken)
							focusField(formElement.current, error.field)
					},
				},
			)
		},
	})

	return (
		<form
			ref={formElement}
			noValidate
			onSubmit={(event) => {
				event.preventDefault()
				void form.handleSubmit()
			}}
		>
			<div className="flex flex-col gap-4">
				<form.Field
					name="team"
					validators={{ onDynamic: ({ value }) => nameProblem(value) }}
				>
					{({ state, name, handleChange }) => (
						<TextInput
							name={name}
							label={fields.team}
							value={state.value}
							error={nameError('team', state.meta.errors[0])}
							onChange={handleChange}
						/>
					)}
				</form.Field>
				<form.Field
					name="project"
					validators={{ onDynamic: ({ value }) => nameProblem(value) }}
				>
					{({ state, name, handleChange }) => (
						<TextInput
							name={name}
							label={fields.project}
							value={state.value}
							error={nameError('project', state.meta.errors[0])}
							onChange={handleChange}
						/>
					)}
				</form.Field>
				<form.Field
					name="owner"
					validators={{
						onDynamic: ({ value }) =>
							value === '' ? texts.create.ownerMissing : undefined,
					}}
				>
					{({ state, name, handleChange }) => (
						<SelectInput
							name={name}
							label={fields.owner}
							placeholder={fields.ownerHint}
							value={state.value}
							groups={[
								{
									label: fields.people,
									options: people.map((person) => ({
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
			</div>
			<DialogActions
				error={create.error && !takenField ? texts.create.failed : undefined}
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

function nameProblem(name: string): string | undefined {
	const problem = displayNameProblem(name)
	return problem && sharedTexts.nameProblems[problem]
}
