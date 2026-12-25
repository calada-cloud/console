import type { MemorySandbox } from '#/modules/sandbox/adapters/memory-sandbox'
import { NotFound } from '#/shared/domain/errors'
import type { Member } from '../domain/member'
import type { TeamsPort } from '../domain/teams.port'

const sampleMembers: Readonly<Record<string, readonly Member[]>> = {
	'produit-web': [
		{ id: 'karim.haddad', name: 'Karim Haddad' },
		{ id: 'lea.martin', name: 'Léa Martin' },
		{ id: 'tom.nguyen', name: 'Tom Nguyen' },
		{ id: 'ines.robert', name: 'Inès Robert' },
		{ id: 'paul.girard', name: 'Paul Girard' },
	],
	donnees: [{ id: 'marc.lefort', name: 'Marc Lefort' }],
	innovation: [{ id: 'samira.benali', name: 'Samira Benali' }],
}

interface Options {
	readonly sandbox: Pick<MemorySandbox, 'respond'>
}

export function createMemoryTeams({ sandbox }: Options): TeamsPort {
	return {
		members: (team, signal) =>
			sandbox.respond(
				'teams.members',
				() => {
					const members = sampleMembers[team]
					if (!members) throw new NotFound()
					return members
				},
				signal,
			),
	}
}
