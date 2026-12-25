import { useState } from 'react'
import { toDistribute } from '#/modules/quotas/domain/quota'
import { limitedCount } from '#/modules/quotas/domain/rules'
import { RulesEditor } from '#/modules/quotas/feature/rules-editor'
import { TeamQuotaEditor } from '#/modules/quotas/feature/team-quota-editor'
import {
	useOrganizationQuota,
	useQuota,
	useRules,
} from '#/modules/quotas/hooks/use-quota'
import { texts as quotaTexts } from '#/modules/quotas/texts'
import type { TeamId } from '#/shared/domain/identifiers'
import { BackLink } from '#/shared/ui/back-link'
import { gather, Loadable } from '#/shared/ui/loadable'
import { Page } from '#/shared/ui/page'
import { PageHeader } from '#/shared/ui/page-header'
import { Section } from '#/shared/ui/section'
import { Skeleton } from '#/shared/ui/skeleton'
import { useLoadedTeam } from '../hooks/use-teams'
import { texts } from '../texts'
import { MembersTable } from '../ui/members-table'
import { AddMember } from './add-member'

export function TeamPage({ id }: { readonly id: TeamId }) {
	const team = useLoadedTeam(id)
	const { name, organization, projects, members } = team
	const [added, setAdded] = useState('')
	const quota = useQuota(id)
	const organizationQuota = useOrganizationQuota(organization.id)
	const rules = useRules(id)

	const editable = gather(
		[quota, organizationQuota],
		quota.data &&
			organizationQuota.data && {
				quota: quota.data,
				free: toDistribute(
					organizationQuota.data.limit,
					organizationQuota.data.teams.map((other) => other.quota.limit),
				),
			},
	)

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
							quota.data?.consumers.length,
						)}{' '}
						{rules.data && (
							<span className="text-foreground">
								{quotaTexts.rules.summary(limitedCount(rules.data))}
							</span>
						)}
					</>
				}
			/>
			<Section title={quotaTexts.editor.title} hint={quotaTexts.team.hint}>
				<Loadable
					source={editable}
					texts={quotaTexts}
					skeleton={<Skeleton className="h-[124px]" />}
				>
					{(loaded) => <TeamQuotaEditor key={id} team={team} {...loaded} />}
				</Loadable>
			</Section>
			<Section title={quotaTexts.rules.title} hint={quotaTexts.rules.hint}>
				<Loadable
					source={rules}
					texts={quotaTexts.rules}
					skeleton={<Skeleton className="h-[220px]" />}
				>
					{(loaded) => <RulesEditor key={id} team={id} rules={loaded} />}
				</Loadable>
			</Section>
			<Section
				title={texts.members.title}
				action={
					<AddMember
						key={id}
						team={team}
						onAdded={(person) => setAdded(texts.add.done(person.name, name))}
					/>
				}
			>
				<p role="status" className="sr-only">
					{added}
				</p>
				<MembersTable members={members} />
			</Section>
		</Page>
	)
}
