import type { Project } from '#/modules/session/domain/session'
import { useSession } from '#/modules/session/hooks/use-session'
import type { AdjustableTeam } from '../ui/quota-help'

/** The team of the project, when the signed in person may change its quota. */
export function useAdjustableTeam({
	organization,
	team,
}: Project): AdjustableTeam {
	const { organizations } = useSession()
	return organizations.some(
		({ id, manages }) => id === organization.id && manages,
	)
		? { organization, team }
		: undefined
}
