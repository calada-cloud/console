import { useRef, useState } from 'react'
import type { Project } from '#/modules/session/domain/session'
import { useSession } from '#/modules/session/hooks/use-session'
import { Section } from '#/shared/ui/section'
import { wayInto } from '../domain/connection'
import type { ServiceDetails } from '../domain/service-details'
import { texts } from '../texts'
import { AccessStatus } from '../ui/access-status'
import { AccessTable } from '../ui/access-table'
import { ConnectCommand } from '../ui/connect-command'
import { GiveAccess } from './give-access'
import { RevokeAccess } from './revoke-access'

interface ServiceAccessProps {
	readonly project: Project
	readonly details: ServiceDetails
	readonly canChange: boolean
	readonly now: Date
}

export function ServiceAccess({
	project,
	details,
	canChange,
	now,
}: ServiceAccessProps) {
	const { user } = useSession()
	const {
		service: { kind, name },
		access,
		accessState,
	} = details
	const giveAccess = useRef<HTMLButtonElement>(null)
	const [done, setDone] = useState('')

	return (
		<Section title={texts.access.title} hint={texts.access.hint}>
			<div className="flex flex-col items-stretch gap-5">
				{kind === 'db' && <ConnectCommand way={wayInto(details, user.id)} />}
				{access.length > 0 && <AccessStatus state={accessState} />}
				<AccessTable
					access={access}
					now={now}
					action={
						canChange
							? ({ beneficiary }) => (
									<RevokeAccess
										project={project}
										service={name}
										beneficiary={beneficiary}
										onRevoked={() => {
											setDone(texts.revoke.done(beneficiary.name))
											return giveAccess.current
										}}
									/>
								)
							: undefined
					}
				/>
				{canChange && (
					<div>
						<GiveAccess
							ref={giveAccess}
							project={project}
							service={name}
							access={access}
							onGranted={(beneficiary) =>
								setDone(texts.grant.done(beneficiary))
							}
						/>
						<p role="status" className="sr-only">
							{done}
						</p>
					</div>
				)}
			</div>
		</Section>
	)
}
