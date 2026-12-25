import { revalidateLogic, useForm } from '@tanstack/react-form'
import { useRef } from 'react'
import { button } from '#/shared/ui/button-styles'
import { Dialog, DialogActions } from '#/shared/ui/dialog'
import { focusField } from '#/shared/ui/focus-field'
import { Loadable } from '#/shared/ui/loadable'
import { SelectInput } from '#/shared/ui/select-input'
import { Skeleton } from '#/shared/ui/skeleton'
import { TextInput } from '#/shared/ui/text-input'
import {
	displayNameProblem,
	type NamedField,
	TeamNameTaken,
} from '../domain/create-team'
import { organizationsOf, peopleOf, type Team } from '../domain/team'
import { useCreateTeam, useTeams } from '../hooks/use-teams'
import { texts } from '../texts'

interface CreateTeamProps {
	/** A new organization is created with its first team. */
	readonly creates: 'team' | 'organization'
	/** The organization to propose first. */
	readonly organization: string
	readonly onCreated: (team: Team) => void
}

export function CreateTeam({ creates, ...props }: CreateTeamProps) {
	const { open, title, description } = texts.create[creates]
	const teams = useTeams()

	return (
		<Dialog
			trigger={
				<button
					type="button"
					className={button({
						intent: creates === 'team' ? 'primary' : 'secondary',
					})}
				>
					{open}
				</button>
			}
			title={title}
			description={description}
		>
			{(close) => (
				<Loadable
					source={teams}
					texts={{ loading: texts.create.loading, failed: texts.peopleFailed }}
					skeleton={<Skeleton className="h-[320px]" />}
				>
					{(loaded) => (
						<CreateTeamForm
							creates={creates}
							teams={loaded}
							organization={props.organization}
							onCreated={(team) => {
								close()
								props.onCreated(team)
							}}
						/>
					)}
				</Loadable>
			)}
		</Dialog>
	)
}

interface CreateTeamFormProps extends CreateTeamProps {
	readonly teams: readonly Team[]
}

function CreateTeamForm({
	creates,
	teams,
	organization,
	onCreated,
}: CreateTeamFormProps) {
	const formElement = useRef<HTMLFormElement>(null)
	const create = useCreateTeam()
	const organizations = organizationsOf(teams)
	const { fields } = texts.create
	const takenField =
		create.error instanceof TeamNameTaken ? create.error.field : undefined
	const nameError = (field: NamedField, problem: string | undefined) =>
		takenField === field ? texts.create.taken[field] : problem

	const form = useForm({
		defaultValues: {
			organization: creates === 'team' ? organization : '',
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
			const existing = organizations.find(({ id }) => id === value.organization)
			if (create.isPending) return
			create.mutate(
				{
					name: value.team,
					project: value.project,
					owner: value.owner,
					organization:
						creates === 'team' && existing
							? existing.id
							: { name: value.organization },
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
					name="organization"
					validators={{ onDynamic: ({ value }) => nameProblem(value) }}
				>
					{({ state, name, handleChange }) =>
						creates === 'team' ? (
							<SelectInput
								name={name}
								label={fields.organization}
								placeholder={fields.organization}
								value={state.value}
								groups={[
									{
										label: fields.organizations,
										options: organizations.map(({ id, name }) => ({
											value: id,
											label: name,
										})),
									},
								]}
								error={state.meta.errors[0]}
								onChange={handleChange}
							/>
						) : (
							<TextInput
								name={name}
								label={fields.organizationName}
								value={state.value}
								error={nameError('organization', state.meta.errors[0])}
								onChange={handleChange}
							/>
						)
					}
				</form.Field>
				<form.Field
					name="team"
					validators={{ onDynamic: ({ value }) => nameProblem(value) }}
				>
					{({ state, name, handleChange }) => (
						<TextInput
							name={name}
							label={creates === 'team' ? fields.team : fields.firstTeam}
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
									options: peopleOf(teams).map((person) => ({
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
					{create.isPending
						? texts.create.pending
						: texts.create[creates].submit}
				</button>
			</DialogActions>
		</form>
	)
}

function nameProblem(name: string): string | undefined {
	const problem = displayNameProblem(name)
	return problem && texts.create.problems[problem]
}
