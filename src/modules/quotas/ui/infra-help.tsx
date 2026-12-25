import { Link } from '@tanstack/react-router'
import type { Project } from '#/modules/session/domain/session'
import { texts } from '../texts'

/** Set only for someone who may change the team. */
export type AdjustableTeam = Project['team'] | undefined

interface InfraHelpProps {
	readonly adjustableTeam: AdjustableTeam
	readonly otherwise: string
}

/** Leads the infra team to the page that solves it, tells the others whom to ask. */
export function InfraHelp({ adjustableTeam, otherwise }: InfraHelpProps) {
	return (
		<p>
			{adjustableTeam ? (
				<Link
					to="/infra/teams/$team"
					params={{ team: adjustableTeam.id }}
					className="font-medium text-link underline underline-offset-2"
				>
					{texts.adjust(adjustableTeam.name)}
				</Link>
			) : (
				otherwise
			)}
		</p>
	)
}
