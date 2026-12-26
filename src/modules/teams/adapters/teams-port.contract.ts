import { describe, expect, it } from 'vitest'
import { AlreadyMember } from '#/modules/organizations/domain/people'
import { NotFound } from '#/shared/domain/errors'
import {
	organizationId,
	type TeamId,
	teamId,
} from '#/shared/domain/identifiers'
import { type CreateTeam, TeamNameTaken } from '../domain/create-team'
import { LastTeamOwner, TeamNotEmpty } from '../domain/team'
import type { TeamsPort } from '../domain/teams.port'

export function describeTeamsPort(
	adapter: string,
	createFixture: () => {
		readonly port: TeamsPort
		/** With services, a plain member, and one owner. */
		readonly team: TeamId
	},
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
			const { port } = createFixture()
			const unknown = teamId('unknown')

			await expect(port.get(unknown)).rejects.toThrow(NotFound)
			await expect(port.delete(unknown)).rejects.toThrow(NotFound)
			await expect(
				port.setRole(unknown, { person: 'unknown', role: 'viewer' }),
			).rejects.toThrow(NotFound)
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

		it('adds a project to a team, once', async () => {
			const { port, team } = createFixture()
			const before = await port.get(team)

			const created = await port.createProject(team, 'Vitrine Été')

			expect(created).toEqual({ id: 'vitrine-ete', name: 'Vitrine Été' })
			expect(await port.get(team)).toEqual({
				...before,
				projects: [...before.projects, created],
			})
			await expect(port.createProject(team, 'vitrine ete')).rejects.toEqual(
				new TeamNameTaken('project'),
			)
			await expect(
				port.createProject(teamId('unknown'), 'Plans'),
			).rejects.toThrow(NotFound)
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

		it('changes a role, and always keeps an owner', async () => {
			const { port, team } = createFixture()
			const { members } = await port.get(team)
			const owner = members.find(({ role }) => role === 'owner')
			const other = members.find(({ role }) => role === 'developer')
			if (!owner || !other) throw new Error('The team needs both')
			const stepDown = { person: owner.id, role: 'viewer' } as const

			await expect(port.setRole(team, stepDown)).rejects.toThrow(LastTeamOwner)
			const changed = await port.setRole(team, {
				person: other.id,
				role: 'owner',
			})
			expect(changed.members).toEqual(
				members.map((member) =>
					member === other ? { ...other, role: 'owner' } : member,
				),
			)
			await port.setRole(team, stepDown)

			expect((await port.get(team)).members).toContainEqual({
				...owner,
				role: 'viewer',
			})
			await expect(
				port.setRole(team, { person: 'unknown', role: 'viewer' }),
			).rejects.toThrow(NotFound)
		})

		it('removes a member, and always keeps an owner', async () => {
			const { port, team } = createFixture()
			const { members } = await port.get(team)
			const owner = members.find(({ role }) => role === 'owner')
			const other = members.find(({ role }) => role !== 'owner')
			if (!owner || !other) throw new Error('The team needs both')

			await expect(port.removeMember(team, owner.id)).rejects.toThrow(
				LastTeamOwner,
			)
			const changed = await port.removeMember(team, other.id)

			expect(changed.members).toEqual(
				members.filter((member) => member !== other),
			)
			expect(await port.get(team)).toEqual(changed)
			expect(await port.removeMember(team, other.id)).toEqual(changed)
			await expect(
				port.removeMember(teamId('unknown'), other.id),
			).rejects.toThrow(NotFound)
		})

		it('deletes a team once it has no service', async () => {
			const fixture = createFixture()
			const { port, team } = fixture
			const before = await port.list()
			const { id } = await port.create(await requestFrom(fixture))

			await port.delete(id)

			await expect(port.get(id)).rejects.toThrow(NotFound)
			await expect(port.delete(team)).rejects.toThrow(TeamNotEmpty)
			expect(await port.list()).toEqual(before)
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
