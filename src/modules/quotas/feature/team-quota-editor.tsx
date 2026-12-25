import type { Team } from '#/modules/teams/domain/team'
import type { Resources } from '#/shared/domain/resources'
import { gather, Loadable, type Loading } from '#/shared/ui/loadable'
import { Skeleton } from '#/shared/ui/skeleton'
import { type Quota, toDistribute } from '../domain/quota'
import { useOrganizationQuota } from '../hooks/use-quota'
import { useSetLimit } from '../hooks/use-quota-changes'
import { texts } from '../texts'
import { LimitEditor } from './limit-editor'

interface TeamQuotaEditorProps {
	readonly team: Team
	readonly quota: Loading<Quota>
}

export function TeamQuotaEditor({ team, quota }: TeamQuotaEditorProps) {
	const organization = useOrganizationQuota(team.organization.id)
	const editable = gather(
		[quota, organization],
		quota.data &&
			organization.data && {
				quota: quota.data,
				free: toDistribute(
					organization.data.limit,
					organization.data.teams.map((other) => other.quota.limit),
				),
			},
	)
	return (
		<Loadable
			source={editable}
			texts={texts}
			skeleton={<Skeleton className="h-[124px]" />}
		>
			{(loaded) => <LoadedEditor team={team} {...loaded} />}
		</Loadable>
	)
}

interface LoadedEditorProps {
	readonly team: Team
	readonly quota: Quota
	/** What the organization can still give. */
	readonly free: Resources
}

function LoadedEditor({ team, quota, free }: LoadedEditorProps) {
	return (
		<LimitEditor
			allowance={quota}
			free={free}
			wording={texts.team}
			setLimit={useSetLimit(team)}
		/>
	)
}
