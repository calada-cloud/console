import { serviceCount } from '#/modules/quotas/domain/quota'
import { limitedCount } from '#/modules/quotas/domain/rules'
import { RulesEditor } from '#/modules/quotas/feature/rules-editor'
import { TeamQuotaEditor } from '#/modules/quotas/feature/team-quota-editor'
import { useQuota, useRules } from '#/modules/quotas/hooks/use-quota'
import { texts as quotaTexts } from '#/modules/quotas/texts'
import { QuotaReading } from '#/modules/quotas/ui/quota-reading'
import type { TeamId } from '#/shared/domain/identifiers'
import { BackLink } from '#/shared/ui/back-link'
import { Loadable } from '#/shared/ui/loadable'
import { Page } from '#/shared/ui/page'
import { PageHeader } from '#/shared/ui/page-header'
import { Section } from '#/shared/ui/section'
import { Skeleton } from '#/shared/ui/skeleton'
import { useLoadedTeam } from '../hooks/use-teams'
import { texts } from '../texts'
import { DeleteTeam } from './delete-team'
import { TeamMembers } from './team-members'
import { TeamProjects } from './team-projects'

interface TeamPageProps {
	readonly id: TeamId
	/** The owners of the team only change its members. */
	readonly manages: boolean
}

export function TeamPage({ id, manages }: TeamPageProps) {
	const team = useLoadedTeam(id)
	const { name, organization, projects, members } = team
	const quota = useQuota(id)
	const rules = useRules(id)

	return (
		<Page>
			<BackLink
				to="/organizations/$organization"
				params={{ organization: organization.id }}
			>
				{organization.name}
			</BackLink>
			<PageHeader
				title={name}
				description={
					<>
						{texts.summary(
							members.length,
							projects.length,
							quota.data && serviceCount(quota.data),
						)}{' '}
						{rules.data && (
							<span className="text-foreground">
								{quotaTexts.rules.summary(limitedCount(rules.data))}
							</span>
						)}
					</>
				}
			/>
			<TeamProjects key={`${id}-projects`} team={team} />
			<Section title={quotaTexts.editor.title} hint={quotaTexts.team.hint}>
				{manages ? (
					<TeamQuotaEditor key={id} team={team} quota={quota} />
				) : (
					<>
						<QuotaReading quota={quota} />
						<p className="mt-4 text-[13px] text-muted">
							{quotaTexts.effect.contact}
						</p>
					</>
				)}
			</Section>
			<Section title={quotaTexts.rules.title} hint={quotaTexts.rules.hint}>
				<Loadable
					source={rules}
					texts={quotaTexts.rules}
					skeleton={<Skeleton className="h-[220px]" />}
				>
					{(loaded) => (
						<RulesEditor
							key={id}
							team={id}
							rules={loaded}
							readOnly={!manages}
						/>
					)}
				</Loadable>
				{!manages && (
					<p className="mt-4 text-[13px] text-muted">
						{quotaTexts.rules.whoChanges}
					</p>
				)}
			</Section>
			<TeamMembers key={id} team={team} manages={manages} />
			{manages && quota.data && <DeleteTeam team={team} quota={quota.data} />}
		</Page>
	)
}
