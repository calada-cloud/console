import { Link } from '@tanstack/react-router'
import type { Project } from '#/modules/session/domain/session'
import { texts } from '../texts'

/** Set only for someone who may change the team. */
export type AdjustableTeam = Pick<Project, 'organization' | 'team'> | undefined

interface QuotaHelpProps {
	readonly adjustableTeam: AdjustableTeam
	readonly otherwise: string
}

/** Leads to the page that solves it, or says whom to ask. */
export function QuotaHelp({ adjustableTeam, otherwise }: QuotaHelpProps) {
	return (
		<p>
			{adjustableTeam ? (
				<Link
					to="/organizations/$organization/teams/$team"
					params={{
						organization: adjustableTeam.organization.id,
						team: adjustableTeam.team.id,
					}}
					className="font-medium text-link underline underline-offset-2"
				>
					{texts.adjust(adjustableTeam.team.name)}
				</Link>
			) : (
				otherwise
			)}
		</p>
	)
}
