import { isInfra, type Project } from '#/modules/session/domain/session'
import { useSession } from '#/modules/session/hooks/use-session'

/** The team of the project, when the signed in person may change its quota. */
export function useAdjustableTeam(
	project: Project,
): Project['team'] | undefined {
	return isInfra(useSession()) ? project.team : undefined
}
