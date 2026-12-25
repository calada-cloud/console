import { describe, expect, it } from 'vitest'
import { NotFound } from '#/shared/domain/errors'
import { type TeamId, teamId } from '#/shared/domain/identifiers'
import { AlreadyMember } from '../domain/add-member'
import { type CreateTeam, TeamNameTaken } from '../domain/create-team'
import type { TeamsPort } from '../domain/teams.port'

export function describeTeamsPort(
	adapter: string,
	createFixture: () => { readonly port: TeamsPort; readonly team: TeamId },
): void {
	describe(`TeamsPort: ${adapter}`, () => {
		const requestFrom = async ({
			port,
			team,
		}: ReturnType<typeof createFixture>): Promise<CreateTeam> => {
			const { organization, members } = await port.get(team)
			const [owner] = members
			if (!owner) throw new Error('The team needs a member')
			return {
				name: 'Atelier Été',
				organization: organization.id,
				project: 'Plans',
				owner: owner.id,
			}
		}

		it('lists each member once', async () => {
			const { port, team } = createFixture()

			const ids = (await port.get(team)).members.map(({ id }) => id)

			expect(ids.length).toBeGreaterThan(0)
			expect(new Set(ids).size).toBe(ids.length)
		})

		it('lists the teams it can open', async () => {
			const { port, team } = createFixture()

			expect(await port.list()).toContainEqual(await port.get(team))
		})

		it('refuses an unknown team', async () => {
			await expect(createFixture().port.get(teamId('unknown'))).rejects.toThrow(
				NotFound,
			)
		})

		it('creates a team with its project and its owner', async () => {
			const fixture = createFixture()
			const request = await requestFrom(fixture)

			const created = await fixture.port.create(request)

			expect(created).toMatchObject({
				name: 'Atelier Été',
				organization: { id: request.organization },
				projects: [{ name: 'Plans' }],
				members: [{ id: request.owner, role: 'owner' }],
			})
			expect(await fixture.port.get(created.id)).toEqual(created)
		})

		it('creates a team in a new organization', async () => {
			const fixture = createFixture()
			const request = await requestFrom(fixture)

			const created = await fixture.port.create({
				...request,
				organization: { name: 'Fabrique' },
			})

			expect(created.organization.name).toBe('Fabrique')
			expect(created.organization.id).not.toBe(request.organization)
		})

		it('adds a person of another team, once', async () => {
			const { port, team } = createFixture()
			const { members } = await port.get(team)
			const [person] = (await port.list())
				.flatMap((other) => other.members)
				.filter(({ id }) => members.every((member) => member.id !== id))
			if (!person) throw new Error('Another team needs a member')
			const request = { person: person.id, role: 'viewer' } as const

			const changed = await port.addMember(team, request)

			expect(changed.members).toHaveLength(members.length + 1)
			expect(changed.members.at(-1)).toMatchObject({
				id: person.id,
				role: 'viewer',
			})
			expect(await port.get(team)).toEqual(changed)
			await expect(port.addMember(team, request)).rejects.toThrow(AlreadyMember)
			await expect(
				port.addMember(team, { ...request, person: 'unknown' }),
			).rejects.toThrow(NotFound)
		})

		it('says which name is taken, and creates nothing', async () => {
			const fixture = createFixture()
			const { port, team } = fixture
			const request = await requestFrom(fixture)
			const { name, projects, organization } = await port.get(team)
			const before = await port.list()

			await expect(port.create({ ...request, name })).rejects.toEqual(
				new TeamNameTaken('team'),
			)
			await expect(
				port.create({ ...request, project: projects[0]?.name ?? '' }),
			).rejects.toMatchObject({ field: 'project' })
			await expect(
				port.create({
					...request,
					organization: { name: organization.name },
				}),
			).rejects.toMatchObject({ field: 'organization' })
			expect(await port.list()).toEqual(before)
		})
	})
}
