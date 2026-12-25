import { revalidateLogic, useForm } from '@tanstack/react-form'
import { useRef } from 'react'
import { button } from '#/shared/ui/button-styles'
import { Dialog, DialogActions } from '#/shared/ui/dialog'
import { focusField } from '#/shared/ui/focus-field'
import { Loadable } from '#/shared/ui/loadable'
import { SegmentedControl } from '#/shared/ui/segmented-control'
import { SelectInput } from '#/shared/ui/select-input'
import { Skeleton } from '#/shared/ui/skeleton'
import { AlreadyMember, candidatesFor } from '../domain/add-member'
import {
	type MemberRole,
	memberRoles,
	type Person,
	type Team,
} from '../domain/team'
import { useAddMember, useTeams } from '../hooks/use-teams'
import { texts } from '../texts'

interface AddMemberProps {
	readonly team: Team
	readonly onAdded: (person: Person) => void
}

export function AddMember({ team, onAdded }: AddMemberProps) {
	const teams = useTeams()

	return (
		<Dialog
			trigger={
				<button type="button" className={button({ intent: 'secondary' })}>
					{texts.add.open}
				</button>
			}
			title={texts.add.title(team.name)}
			description={texts.add.description}
		>
			{(close) => (
				<Loadable
					source={teams}
					texts={{ loading: texts.create.loading, failed: texts.peopleFailed }}
					skeleton={<Skeleton className="h-[204px]" />}
				>
					{(loaded) => (
						<AddMemberForm
							team={team}
							candidates={candidatesFor(team, loaded)}
							onAdded={(person) => {
								close()
								onAdded(person)
							}}
						/>
					)}
				</Loadable>
			)}
		</Dialog>
	)
}

interface AddMemberFormProps extends AddMemberProps {
	readonly candidates: readonly Person[]
}

interface AddMemberValues {
	readonly person: string
	readonly role: MemberRole
}

const defaultValues: AddMemberValues = { person: '', role: 'developer' }

function AddMemberForm({ team, candidates, onAdded }: AddMemberFormProps) {
	const formElement = useRef<HTMLFormElement>(null)
	const add = useAddMember(team.id)

	const form = useForm({
		defaultValues,
		validationLogic: revalidateLogic(),
		onSubmitInvalid: () => focusField(formElement.current, 'person'),
		onSubmit: ({ value }) => {
			const person = candidates.find(({ id }) => id === value.person)
			if (!person || add.isPending) return
			add.mutate(value, { onSuccess: () => onAdded(person) })
		},
	})

	if (candidates.length === 0) return <p>{texts.add.nobodyLeft}</p>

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
							value === '' ? texts.add.personMissing : undefined,
					}}
				>
					{({ state, name, handleChange }) => (
						<SelectInput
							name={name}
							label={texts.add.person}
							placeholder={texts.add.personHint}
							value={state.value}
							groups={[
								{
									label: texts.add.people,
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
				<form.Field name="role">
					{({ state, name, handleChange }) => (
						<div>
							<SegmentedControl
								name={name}
								label={texts.members.role}
								value={state.value}
								options={memberRoles.map((role) => ({
									value: role,
									label: texts.add.roles[role],
								}))}
								onChange={handleChange}
							/>
							<p aria-live="polite" className="mt-2 text-[13px] text-muted">
								{texts.members.rightsOf[state.value]}
							</p>
						</div>
					)}
				</form.Field>
			</div>
			<DialogActions error={add.error ? problemOf(add.error) : undefined}>
				<button
					type="submit"
					aria-disabled={add.isPending}
					className={button()}
				>
					{add.isPending ? texts.add.pending : texts.add.submit}
				</button>
			</DialogActions>
		</form>
	)
}

function problemOf(error: Error): string {
	return error instanceof AlreadyMember ? texts.add.already : texts.add.failed
}
