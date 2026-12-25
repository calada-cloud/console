import { createInstantSandbox } from '#/app/testing/instant-sandbox'
import { teamId } from '#/shared/domain/identifiers'
import { createMemoryTeams } from './memory-teams'
import { describeTeamsPort } from './teams-port.contract'

describeTeamsPort('memory', () => ({
	port: createMemoryTeams({ sandbox: createInstantSandbox() }),
	team: teamId('produit-web'),
}))
