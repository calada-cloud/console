import type { Team } from '#/modules/teams/domain/team'
import type { Resources } from '#/shared/domain/resources'
import type { Quota } from '../domain/quota'
import { useSetLimit } from '../hooks/use-quota-changes'
import { texts } from '../texts'
import { LimitEditor } from './limit-editor'

interface TeamQuotaEditorProps {
	readonly team: Team
	readonly quota: Quota
	/** What the organization can still give. */
	readonly free: Resources
}

export function TeamQuotaEditor({ team, quota, free }: TeamQuotaEditorProps) {
	return (
		<LimitEditor
			allowance={quota}
			free={free}
			wording={texts.team}
			setLimit={useSetLimit(team)}
		/>
	)
}
