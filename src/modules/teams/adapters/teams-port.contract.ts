import { describe, expect, it } from 'vitest'
import { AlreadyMember } from '#/modules/organizations/domain/people'
import { NotFound } from '#/shared/domain/errors'
import {
	organizationId,
	type TeamId,
	teamId,
} from '#/shared/domain/identifiers'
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

		it('lists the teams of one organization', async () => {
			const { port, team } = createFixture()
			const { organization } = await port.get(team)
			const every = await port.list()

			const teams = await port.ofOrganization(organization.id)

			expect(teams.length).toBeLessThan(every.length)
			expect(teams).toEqual(
				every.filter((other) => other.organization.id === organization.id),
			)
			await expect(
				port.ofOrganization(organizationId('unknown')),
			).rejects.toThrow(NotFound)
		})

		it('refuses an unknown organization', async () => {
			const fixture = createFixture()

			await expect(
				fixture.port.create({
					...(await requestFrom(fixture)),
					organization: organizationId('unknown'),
				}),
			).rejects.toThrow(NotFound)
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
			const { name, projects } = await port.get(team)
			const before = await port.list()

			await expect(port.create({ ...request, name })).rejects.toEqual(
				new TeamNameTaken('team'),
			)
			await expect(
				port.create({ ...request, project: projects[0]?.name ?? '' }),
			).rejects.toMatchObject({ field: 'project' })
			expect(await port.list()).toEqual(before)
		})
	})
}
