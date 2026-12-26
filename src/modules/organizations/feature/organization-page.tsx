import { useNavigate } from '@tanstack/react-router'
import { OrganizationQuota } from '#/modules/quotas/feature/organization-quota'
import { useOrganizationQuota } from '#/modules/quotas/hooks/use-quota'
import {
	isInfra,
	projectsIn,
	type ReachableOrganization,
} from '#/modules/session/domain/session'
import { useSession } from '#/modules/session/hooks/use-session'
import { isOwnedBy } from '#/modules/teams/domain/team'
import { CreateTeam } from '#/modules/teams/feature/create-team'
import { useOrganizationTeams } from '#/modules/teams/hooks/use-teams'
import { gather, Loadable } from '#/shared/ui/loadable'
import { Page } from '#/shared/ui/page'
import { PageHeader } from '#/shared/ui/page-header'
import { Section } from '#/shared/ui/section'
import { Skeleton } from '#/shared/ui/skeleton'
import { useOrganization } from '../hooks/use-organizations'
import { texts } from '../texts'
import { TeamsList } from '../ui/teams-list'
import { DeleteOrganization } from './delete-organization'
import { OrganizationMembers } from './organization-members'
import { RenameOrganization } from './rename-organization'

export function OrganizationPage({
	organization,
}: {
	readonly organization: ReachableOrganization
}) {
	const { id, name, manages } = organization
	const session = useSession()
	const navigate = useNavigate()
	const details = useOrganization(id)
	const teams = useOrganizationTeams(id)
	const quota = useOrganizationQuota(id)

	const rows = gather(
		[teams, quota],
		teams.data &&
			quota.data &&
			teams.data.flatMap((team) =>
				quota.data.teams
					.filter((candidate) => candidate.team === team.id)
					.map((candidate) => ({ team, quota: candidate.quota })),
			),
	)
	const counts = [
		teams.data && texts.teamCount(teams.data.length),
		teams.data &&
			texts.projectCount(teams.data.flatMap(({ projects }) => projects).length),
		details.data && texts.memberCount(details.data.members.length),
	].filter(Boolean)

	return (
		<Page>
			<PageHeader
				title={name}
				description={counts.length > 0 ? `${counts.join(', ')}.` : '\u00a0'}
				action={
					manages && (
						<div className="flex flex-wrap gap-2">
							<RenameOrganization key={id} organization={organization} />
							<CreateTeam
								organization={organization}
								onCreated={(team) =>
									void navigate({
										to: '/organizations/$organization/teams/$team',
										params: { organization: id, team: team.id },
									})
								}
							/>
						</div>
					)
				}
			/>
			<OrganizationQuota key={id} organization={id} />
			<Section title={texts.teams.title}>
				<Loadable
					source={rows}
					texts={texts.teams}
					skeleton={<Skeleton className="h-[260px]" />}
				>
					{(loaded) =>
						loaded.length === 0 ? (
							<p className="text-[14px] text-muted">
								{manages ? texts.teams.emptyForManager : texts.teams.empty}
							</p>
						) : (
							<TeamsList
								rows={loaded}
								canOpen={(team) => manages || isOwnedBy(team, session.user)}
								reachableProjects={
									new Set(
										projectsIn(session, organization).map(
											(project) => project.id,
										),
									)
								}
							/>
						)
					}
				</Loadable>
			</Section>
			<OrganizationMembers
				key={`${id}-members`}
				organization={details}
				teams={teams}
				manages={manages}
			/>
			{isInfra(session) && details.data && teams.data && (
				<DeleteOrganization
					organization={details.data}
					teamCount={teams.data.length}
				/>
			)}
		</Page>
	)
}
