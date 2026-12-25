import { useForm } from '@tanstack/react-form'
import { useState } from 'react'
import type { Project } from '#/modules/session/domain/session'
import { useMembers } from '#/modules/teams/hooks/use-members'
import type { ServiceName } from '#/shared/domain/identifiers'
import { button } from '#/shared/ui/button-styles'
import { Dialog, DialogActions } from '#/shared/ui/dialog'
import { Loadable } from '#/shared/ui/loadable'
import { SegmentedControl } from '#/shared/ui/segmented-control'
import { SelectInput } from '#/shared/ui/select-input'
import { Skeleton } from '#/shared/ui/skeleton'
import {
	type AccessRole,
	accessRoles,
	type Beneficiary,
	type Grant,
	withoutAccess,
} from '../domain/access'
import { useGrantAccess } from '../hooks/use-service-changes'
import { useServices } from '../hooks/use-services'
import { changeProblem } from '../problems'
import { texts } from '../texts'

interface GiveAccessProps {
	readonly project: Project
	readonly service: ServiceName
	readonly access: readonly Grant[]
}

export function GiveAccess({ project, service, access }: GiveAccessProps) {
	const [granted, setGranted] = useState<string>()

	return (
		<div>
			<Dialog
				trigger={
					<button type="button" className={button({ intent: 'secondary' })}>
						{texts.grant.open}
					</button>
				}
				title={texts.grant.title(service)}
				description={texts.grant.description}
			>
				{(close) => (
					<GrantCandidates
						project={project}
						service={service}
						access={access}
						onGranted={(name) => {
							setGranted(name)
							close()
						}}
					/>
				)}
			</Dialog>
			<p role="status" className="sr-only">
				{granted && texts.grant.done(granted)}
			</p>
		</div>
	)
}

interface GrantProps {
	readonly project: Project
	readonly service: ServiceName
	readonly onGranted: (name: string) => void
}

function GrantCandidates({
	access,
	...props
}: GrantProps & Pick<GiveAccessProps, 'access'>) {
	const { project } = props
	const services = useServices(project.id)
	const members = useMembers(project.team.id)
	const skeleton = <Skeleton className="h-[204px]" />

	return (
		<Loadable source={services} texts={texts} skeleton={skeleton}>
			{(loadedServices) => (
				<Loadable source={members} texts={texts.grant} skeleton={skeleton}>
					{(loadedMembers) => (
						<GrantForm
							{...props}
							candidates={withoutAccess(
								[
									...loadedServices
										.filter(({ kind }) => kind === 'app')
										.map(
											({ name }): Beneficiary => ({
												kind: 'application',
												id: name,
												name,
											}),
										),
									...loadedMembers.map(
										({ id, name }): Beneficiary => ({
											kind: 'member',
											id,
											name,
										}),
									),
								],
								access,
							)}
						/>
					)}
				</Loadable>
			)}
		</Loadable>
	)
}

interface GrantFormProps extends GrantProps {
	readonly candidates: readonly Beneficiary[]
}

interface GrantValues {
	readonly beneficiary: string
	readonly role: AccessRole
}

const defaultValues: GrantValues = { beneficiary: '', role: 'read' }

const keyOf = ({ kind, id }: Beneficiary) => `${kind}:${id}`

function GrantForm({
	project,
	service,
	candidates,
	onGranted,
}: GrantFormProps) {
	const grant = useGrantAccess(project, service)
	const find = (key: string) =>
		candidates.find((candidate) => keyOf(candidate) === key)
	const optionsOf = (kind: Beneficiary['kind']) =>
		candidates
			.filter((candidate) => candidate.kind === kind)
			.map((candidate) => ({ value: keyOf(candidate), label: candidate.name }))

	const form = useForm({
		defaultValues,
		onSubmit: ({ value }) => {
			const beneficiary = find(value.beneficiary)
			if (!beneficiary || grant.isPending) return
			grant.mutate(
				{ beneficiary, role: value.role },
				{ onSuccess: () => onGranted(beneficiary.name) },
			)
		},
	})

	if (candidates.length === 0) return <p>{texts.grant.nobodyLeft}</p>

	return (
		<form
			noValidate
			onSubmit={(event) => {
				event.preventDefault()
				void form.handleSubmit()
			}}
		>
			<div className="flex flex-col gap-5">
				<form.Field
					name="beneficiary"
					validators={{
						onSubmit: ({ value }) =>
							find(value) ? undefined : texts.grant.beneficiaryMissing,
					}}
				>
					{({ state, name, handleChange }) => (
						<SelectInput
							name={name}
							label={texts.grant.beneficiary}
							placeholder={texts.grant.placeholder}
							value={state.value}
							groups={[
								{
									label: texts.grant.applications,
									options: optionsOf('application'),
								},
								{
									label: texts.grant.members(project.team.name),
									options: optionsOf('member'),
								},
							]}
							error={state.meta.errors[0]}
							onChange={handleChange}
						/>
					)}
				</form.Field>
				<form.Field name="role">
					{({ state, name, handleChange }) => (
						<SegmentedControl
							name={name}
							label={texts.access.role}
							value={state.value}
							options={accessRoles.map((role) => ({
								value: role,
								label: texts.access.roles[role],
							}))}
							onChange={handleChange}
						/>
					)}
				</form.Field>
			</div>
			<DialogActions
				error={
					grant.error
						? changeProblem(grant.error, texts.grant.unchanged)
						: undefined
				}
			>
				<button
					type="submit"
					aria-disabled={grant.isPending}
					className={button()}
				>
					{grant.isPending ? texts.grant.pending : texts.grant.submit}
				</button>
			</DialogActions>
		</form>
	)
}
