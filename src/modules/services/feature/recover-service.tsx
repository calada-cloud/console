import { useNavigate } from '@tanstack/react-router'
import type { Project } from '#/modules/session/domain/session'
import type { ServiceName } from '#/shared/domain/identifiers'
import { button } from '#/shared/ui/button-styles'
import { ConfirmForm } from '#/shared/ui/confirm-form'
import { Dialog } from '#/shared/ui/dialog'
import { useRecoverService } from '../hooks/use-service-changes'
import { recoveryProblem } from '../problems'
import { texts } from '../texts'

interface RecoverServiceProps {
	readonly project: Project
	readonly name: ServiceName
}

export function RecoverService({ project, name }: RecoverServiceProps) {
	return (
		<Dialog
			trigger={
				<button
					type="button"
					aria-label={texts.recovery.label(name)}
					className={button({ intent: 'secondary' })}
				>
					{texts.recovery.open}
				</button>
			}
			title={texts.recovery.title(name)}
			description={texts.recovery.description}
		>
			{() => <RecoverForm project={project} name={name} />}
		</Dialog>
	)
}

function RecoverForm({ project, name }: RecoverServiceProps) {
	const navigate = useNavigate()
	const recover = useRecoverService(project)
	return (
		<ConfirmForm
			intent="primary"
			submit={texts.recovery.open}
			pending={texts.recovery.pending}
			isPending={recover.isPending}
			error={recover.error ? recoveryProblem(recover.error) : undefined}
			onConfirm={() =>
				recover.mutate(name, {
					onSuccess: () =>
						navigate({
							to: '/projects/$project/services/$name',
							params: { project: project.id, name },
						}),
				})
			}
		/>
	)
}
