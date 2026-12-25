import type { Project } from '#/modules/session/domain/session'
import type { ServiceName } from '#/shared/domain/identifiers'
import { button } from '#/shared/ui/button-styles'
import { Dialog, DialogActions } from '#/shared/ui/dialog'
import type { Beneficiary } from '../domain/access'
import { useRevokeAccess } from '../hooks/use-service-changes'
import { changeProblem } from '../problems'
import { texts } from '../texts'

interface RevokeAccessProps {
	readonly project: Project
	readonly service: ServiceName
	readonly beneficiary: Beneficiary
	/** Returns what takes the focus: the row leaves with its button. */
	readonly onRevoked: () => HTMLElement | null
}

export function RevokeAccess({
	project,
	service,
	beneficiary,
	onRevoked,
}: RevokeAccessProps) {
	const { name } = beneficiary
	return (
		<Dialog
			trigger={
				<button
					type="button"
					aria-label={texts.revoke.label(name)}
					className="-mr-2 min-h-8 cursor-pointer rounded-[8px] px-2 font-medium text-danger-ink hover:bg-secondary"
				>
					{texts.revoke.open}
				</button>
			}
			title={texts.revoke.title(name)}
			description={texts.revoke.description(name, service)}
		>
			{(close) => (
				<RevokeForm
					project={project}
					service={service}
					beneficiary={beneficiary}
					onRevoked={() => close(onRevoked())}
				/>
			)}
		</Dialog>
	)
}

function RevokeForm({
	project,
	service,
	beneficiary,
	onRevoked,
}: Omit<RevokeAccessProps, 'onRevoked'> & { readonly onRevoked: () => void }) {
	const revoke = useRevokeAccess(project, service)
	return (
		<form
			onSubmit={(event) => {
				event.preventDefault()
				if (!revoke.isPending)
					revoke.mutate(beneficiary, { onSuccess: onRevoked })
			}}
		>
			<DialogActions
				error={
					revoke.error
						? changeProblem(revoke.error, texts.revoke.unchanged)
						: undefined
				}
			>
				<button
					type="submit"
					aria-disabled={revoke.isPending}
					className={button({ intent: 'danger' })}
				>
					{revoke.isPending ? texts.revoke.pending : texts.revoke.submit}
				</button>
			</DialogActions>
		</form>
	)
}
