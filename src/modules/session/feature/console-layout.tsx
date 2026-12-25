import { useLocation, useParams } from '@tanstack/react-router'
import { ChevronsUpDown } from 'lucide-react'
import type { ReactNode } from 'react'
import { usePorts } from '#/app/use-ports'
import { useQuota } from '#/modules/quotas/hooks/use-quota'
import { QuotaCard } from '#/modules/quotas/ui/quota-card'
import type { SandboxPort } from '#/modules/sandbox/domain/sandbox.port'
import { useSandbox } from '#/modules/sandbox/hooks/use-sandbox'
import { SandboxMenu } from '#/modules/sandbox/ui/sandbox-menu'
import { countByKind } from '#/modules/services/domain/service'
import { useServices } from '#/modules/services/hooks/use-services'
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
import { SearchBar } from '../ui/search-bar'
import { searchGroups } from '../ui/search-entries'

export function ConsoleLayout({ children }: { readonly children: ReactNode }) {
	const session = useSession()
	const { sandbox } = usePorts()
	const location = useLocation({ select: ({ href }) => href })
	const openService = useParams({ strict: false, select: ({ name }) => name })
	const openTeam = useParams({ strict: false, select: ({ team }) => team })
	const project = useActiveProject(session)
	const organizations = organizationsOf(session)
	const showInfrastructure = isInfra(session)
	const { data: services } = useServices(project.id)
	const { data: quota } = useQuota(project.team.id)

	return (
		<ConsoleFrame
			location={location}
			breadcrumb={
				<Breadcrumb
					project={project}
					projects={projectsIn(session, project.organization)}
					organizations={organizations}
				/>
			}
			search={
				<SearchBar
					groups={searchGroups({
						project,
						projects: session.projects,
						organizations,
						showInfrastructure,
						services: services ?? [],
					})}
				/>
			}
			account={
				sandbox ? (
					<SandboxAccount sandbox={sandbox} user={session.user} />
				) : (
					<div className="px-1.5">
						<Account user={session.user} />
					</div>
				)
			}
			navigation={
				<Navigation
					project={project}
					showInfrastructure={showInfrastructure}
					serviceCounts={services && countByKind(services)}
					openKind={services?.find(({ name }) => name === openService)?.kind}
					openTeam={openTeam}
					quota={quota && <QuotaCard project={project} quota={quota} />}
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
				className="squircle flex min-h-11 cursor-pointer items-center gap-2.5 rounded-[9px] px-1.5 hover:bg-rail-accent/60 data-[state=open]:bg-rail-accent/60"
			>
				<Account user={user} />
				<ChevronsUpDown
					size={14}
					className="text-subtle max-lg:hidden"
					aria-hidden
				/>
			</button>
		</SandboxMenu>
	)
}
