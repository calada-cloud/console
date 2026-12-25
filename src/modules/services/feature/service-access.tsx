import { useRef, useState } from 'react'
import type { Project } from '#/modules/session/domain/session'
import { Section } from '#/shared/ui/section'
import type { Grant } from '../domain/access'
import type { Service } from '../domain/service'
import { texts } from '../texts'
import { AccessTable } from '../ui/access-table'
import { ConnectCommand } from '../ui/connect-command'
import { GiveAccess } from './give-access'
import { RevokeAccess } from './revoke-access'

interface ServiceAccessProps {
	readonly project: Project
	readonly service: Service
	readonly access: readonly Grant[]
	readonly canChange: boolean
	readonly now: Date
}

export function ServiceAccess({
	project,
	service: { kind, name },
	access,
	canChange,
	now,
}: ServiceAccessProps) {
	const giveAccess = useRef<HTMLButtonElement>(null)
	const [done, setDone] = useState('')

	return (
		<Section title={texts.access.title} hint={texts.access.hint}>
			<div className="flex flex-col items-stretch gap-5">
				{kind === 'db' && <ConnectCommand service={name} />}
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
