import { useLocation, useNavigate, useParams } from '@tanstack/react-router'
import { ChevronsUpDown, Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import { usePorts } from '#/app/use-ports'
import { CreateOrganization } from '#/modules/organizations/feature/create-organization'
import { texts as organizationTexts } from '#/modules/organizations/texts'
import { useOpenQuota } from '#/modules/quotas/hooks/use-quota'
import { QuotaCard } from '#/modules/quotas/ui/quota-card'
import type { SandboxPort } from '#/modules/sandbox/domain/sandbox.port'
import { useSandbox } from '#/modules/sandbox/hooks/use-sandbox'
import { SandboxMenu } from '#/modules/sandbox/ui/sandbox-menu'
import { countByKind } from '#/modules/services/domain/service'
import { useOpenServices } from '#/modules/services/hooks/use-services'
import { isInfra, type User } from '../domain/session'
import { usePlace } from '../hooks/use-place'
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
	const showsTeam = useParams({
		strict: false,
		select: ({ team }) => team !== undefined,
	})
	const place = usePlace(session)
	const { project } = place
	const showInfrastructure = isInfra(session)
	const services = useOpenServices(project?.id)
	const quota = useOpenQuota(project?.team.id)

	return (
		<ConsoleFrame
			location={location}
			breadcrumb={
				<Breadcrumb
					session={session}
					place={place}
					createOrganization={
						showInfrastructure
							? (close) => <NewOrganization onCreated={close} />
							: undefined
					}
				/>
			}
			search={
				<SearchBar
					groups={searchGroups({
						session,
						place,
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
					place={place}
					showInfrastructure={showInfrastructure}
					serviceCounts={services && countByKind(services)}
					openKind={services?.find(({ name }) => name === openService)?.kind}
					showsTeam={showsTeam}
					quota={
						project && quota && <QuotaCard project={project} quota={quota} />
					}
				/>
			}
		>
			{children}
		</ConsoleFrame>
	)
}

function NewOrganization({ onCreated }: { readonly onCreated: () => void }) {
	const navigate = useNavigate()
	return (
		<CreateOrganization
			trigger={
				<button
					type="button"
					className="-outline-offset-2 flex min-h-9 w-full cursor-pointer items-center gap-2.5 rounded-[8px] px-2.5 text-left font-medium hover:bg-highlight"
				>
					<Plus
						size={16}
						strokeWidth={1.7}
						className="flex-none text-soft"
						aria-hidden
					/>
					{organizationTexts.create.open}
				</button>
			}
			onCreated={({ id }) => {
				onCreated()
				void navigate({
					to: '/organizations/$organization',
					params: { organization: id },
				})
			}}
		/>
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
