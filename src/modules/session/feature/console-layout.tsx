import { useLocation } from '@tanstack/react-router'
import { ChevronsUpDown } from 'lucide-react'
import type { ReactNode } from 'react'
import { usePorts } from '#/app/use-ports'
import type { SandboxPort } from '#/modules/sandbox/domain/sandbox.port'
import { useSandbox } from '#/modules/sandbox/hooks/use-sandbox'
import { SandboxMenu } from '#/modules/sandbox/ui/sandbox-menu'
import {
	isInfra,
	organizationsOf,
	projectsIn,
	type User,
} from '../domain/session'
import { useActiveProject } from '../hooks/use-active-project'
import { useSession } from '../hooks/use-session'
import { Account } from '../ui/account'
import { Breadcrumb } from '../ui/breadcrumb'
import { ConsoleFrame } from '../ui/console-frame'
import { Navigation } from '../ui/navigation'

const accountSpacing = 'px-3.5 pt-3 pb-3.5'

export function ConsoleLayout({ children }: { readonly children: ReactNode }) {
	const session = useSession()
	const { sandbox } = usePorts()
	const location = useLocation({ select: ({ href }) => href })
	const project = useActiveProject(session)

	return (
		<ConsoleFrame
			location={location}
			breadcrumb={
				<Breadcrumb
					project={project}
					projects={projectsIn(session, project.organization)}
					organizations={organizationsOf(session)}
				/>
			}
			navigation={
				<Navigation
					project={project}
					showInfrastructure={isInfra(session)}
					account={
						sandbox ? (
							<SandboxAccount sandbox={sandbox} user={session.user} />
						) : (
							<div className={accountSpacing}>
								<Account user={session.user} />
							</div>
						)
					}
				/>
			}
		>
			{children}
		</ConsoleFrame>
	)
}

interface SandboxAccountProps {
	readonly sandbox: SandboxPort
	readonly user: User
}

function SandboxAccount({ sandbox, user }: SandboxAccountProps) {
	const { state, signInAs, setNetwork } = useSandbox(sandbox)
	return (
		<SandboxMenu state={state} onSignInAs={signInAs} onSetNetwork={setNetwork}>
			<button
				type="button"
				className={`${accountSpacing} flex w-full cursor-pointer items-center justify-between -outline-offset-2`}
			>
				<Account user={user} />
				<ChevronsUpDown size={14} className="text-muted" aria-hidden />
			</button>
		</SandboxMenu>
	)
}
