import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { capacityOf } from '#/modules/platform/domain/platform'
import { usePlatform } from '#/modules/platform/hooks/use-platform'
import { toDistribute } from '#/modules/quotas/domain/quota'
import { limitedCount } from '#/modules/quotas/domain/rules'
import { QuotaEditor } from '#/modules/quotas/feature/quota-editor'
import { RulesEditor } from '#/modules/quotas/feature/rules-editor'
import {
	useEveryQuota,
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
import type { Team } from '../domain/team'
import { useLoadedTeam } from '../hooks/use-teams'
import { texts } from '../texts'
import { MembersTable } from '../ui/members-table'
import { AddMember } from './add-member'
import { CreateTeam } from './create-team'

export function TeamPage({ id }: { readonly id: TeamId }) {
	const team = useLoadedTeam(id)
	const { name, organization, projects, members } = team
	const navigate = useNavigate()
	const [created, setCreated] = useState<Team>()
	const [added, setAdded] = useState('')
	const quota = useQuota(id)
	const quotas = useEveryQuota()
	const platform = usePlatform()
	const rules = useRules(id)

	const editable = gather(
		[quota, quotas, platform],
		quota.data &&
			quotas.data &&
			platform.data && {
				quota: quota.data,
				free: toDistribute(
					capacityOf(platform.data.machines),
					quotas.data.map((other) => other.quota),
				),
			},
	)
	const openCreated = (newTeam: Team) => {
		setCreated(newTeam)
		void navigate({ to: '/infra/teams/$team', params: { team: newTeam.id } })
	}

	return (
		<Page>
			<BackLink to="/infra">{texts.back}</BackLink>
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
				action={
					<div className="flex flex-wrap gap-2">
						<CreateTeam
							creates="organization"
							organization={organization.id}
							onCreated={openCreated}
						/>
						<CreateTeam
							creates="team"
							organization={organization.id}
							onCreated={openCreated}
						/>
						<p role="status" className="sr-only">
							{created && texts.create.done(created.name)}
						</p>
					</div>
				}
			/>
			<Section title={quotaTexts.editor.title} hint={quotaTexts.editor.hint}>
				<Loadable
					source={editable}
					texts={quotaTexts}
					skeleton={<Skeleton className="h-[124px]" />}
				>
					{(loaded) => <QuotaEditor key={id} team={id} {...loaded} />}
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
