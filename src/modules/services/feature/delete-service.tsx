import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import type { Project } from '#/modules/session/domain/session'
import { button } from '#/shared/ui/button-styles'
import { Dialog, DialogActions } from '#/shared/ui/dialog'
import { TextInput } from '#/shared/ui/text-input'
import type { ServiceDetails } from '../domain/service-details'
import { useDeleteService } from '../hooks/use-service-changes'
import { changeProblem } from '../problems'
import { texts } from '../texts'

interface DeleteServiceProps {
	readonly project: Project
	readonly details: ServiceDetails
}

const list = new Intl.ListFormat('fr-FR')

export function DeleteService({ project, details }: DeleteServiceProps) {
	const { service, access, retainDays } = details
	const { delete: action, deleted } = texts.kinds[service.kind]
	const consequence =
		retainDays > 0
			? texts.deletion.recoverable(deleted, retainDays)
			: texts.deletion.final(deleted)
	const names = access.map(({ beneficiary }) => beneficiary.name)

	return (
		<footer className="flex flex-wrap items-center justify-between gap-3 border-border border-t pt-5">
			<p className="text-[14px] text-muted">{consequence}</p>
			<Dialog
				trigger={
					<button type="button" className={button({ intent: 'danger-quiet' })}>
						{action}
					</button>
				}
				title={texts.deletion.title(service.name)}
				description={
					<>
						{consequence}
						{names.length > 0 &&
							` ${texts.deletion.loseAccess(list.format(names), names.length > 1)}`}
					</>
				}
			>
				{() => <DeleteForm project={project} service={service} />}
			</Dialog>
		</footer>
	)
}

interface DeleteFormProps {
	readonly project: Project
	readonly service: ServiceDetails['service']
}

function DeleteForm({ project, service: { name, kind } }: DeleteFormProps) {
	const navigate = useNavigate()
	const remove = useDeleteService(project)
	const [typed, setTyped] = useState('')
	const confirmed = typed === name

	return (
		<form
			onSubmit={(event) => {
				event.preventDefault()
				if (!confirmed || remove.isPending) return
				remove.mutate(name, {
					onSuccess: () =>
						navigate({
							to: '/projects/$project/services',
							params: { project: project.id },
							search: { type: kind },
							replace: true,
						}),
				})
			}}
		>
			<TextInput
				name="confirmation"
				label={texts.deletion.confirm(name)}
				value={typed}
				error={undefined}
				onChange={setTyped}
			/>
			<DialogActions
				error={
					remove.error
						? changeProblem(remove.error, texts.deletion.unchanged)
						: undefined
				}
			>
				<button
					type="submit"
					disabled={!confirmed}
					aria-disabled={!confirmed || remove.isPending}
					className={button({ intent: 'danger' })}
				>
					{remove.isPending ? texts.deletion.pending : texts.kinds[kind].delete}
				</button>
			</DialogActions>
		</form>
	)
}
