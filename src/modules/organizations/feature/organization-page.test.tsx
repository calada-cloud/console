import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { expectAccessible } from '#/app/testing/expect-accessible'
import { renderApp } from '#/app/testing/render-app'

const heading = (name: string) =>
	screen.findByRole('heading', { level: 1, name })

const section = (name: string) => screen.findByRole('region', { name })

const createOrganization = async (name: string) => {
	const app = renderApp('/projects/boutique')
	await userEvent.click(
		await screen.findByRole('button', { name: /Changer d'organisation/ }),
	)
	await userEvent.click(
		await screen.findByRole('button', { name: 'Créer une organisation' }),
	)
	await userEvent.type(
		await screen.findByLabelText("Nom de l'organisation"),
		`${name}{Enter}`,
	)
	await heading(name)
	return app
}

describe('organization page', () => {
	it('shows its quota, its teams and its members', async () => {
		renderApp('/organizations/exemple')

		await heading('Exemple')
		expect(
			await screen.findByText('3 équipes, 4 projets, 17 membres.'),
		).toBeVisible()
		expect(await screen.findByRole('textbox', { name: 'Mémoire' })).toHaveValue(
			'192',
		)
		expect(screen.getByText(/160\sGo répartis, 32 à répartir/)).toBeVisible()
		const teams = within(await section('Équipes'))
		expect(
			teams
				.getAllByRole('heading', { level: 3 })
				.map(({ textContent }) => textContent),
		).toEqual(['Produit web', 'Données', 'Interne'])
		expect(teams.getByRole('link', { name: 'Boutique' })).toBeVisible()
		const [, first] = within(await section('Membres')).getAllByRole('row')
		expect(first).toHaveTextContent(/^Karim Haddad/)
		expect(
			within(first ?? document.body).getByRole('combobox', {
				name: 'Rôle de Karim Haddad',
			}),
		).toHaveValue('owner')
		await expectAccessible()
	})

	it('gives the organization what the platform has left, and no more', async () => {
		renderApp('/organizations/exemple')
		const memory = await screen.findByRole('textbox', { name: 'Mémoire' })

		await userEvent.clear(memory)
		await userEvent.type(memory, '400')
		expect(
			screen.getByText(
				/Au plus 288\sGo : la plateforme n'a rien d'autre à distribuer/,
			),
		).toBeVisible()
		await userEvent.clear(memory)
		await userEvent.type(memory, '100')
		expect(
			screen.getByText(
				/Au moins 160\sGo : c'est déjà réparti entre les équipes/,
			),
		).toBeVisible()
		await userEvent.clear(memory)
		await userEvent.type(memory, '200')
		await userEvent.click(
			screen.getByRole('button', { name: 'Enregistrer le quota' }),
		)

		expect(await screen.findByText('Le quota a changé.')).toBeInTheDocument()
		expect(screen.getByText(/160\sGo répartis, 40 à répartir/)).toBeVisible()
	})

	it('lets an owner create teams within the quota they cannot change', async () => {
		const { router } = renderApp('/organizations/exemple', {
			accountId: 'karim.haddad',
		})
		expect(await screen.findByText(/^32\sGo à répartir$/)).toBeVisible()
		expect(screen.getByText(/160\sGo répartis sur 192/)).toBeVisible()
		expect(
			screen.getByText("L'équipe infra peut changer ce quota."),
		).toBeVisible()
		expect(screen.queryByRole('textbox', { name: 'Mémoire' })).toBeNull()
		const teams = within(await section('Équipes'))
		expect(teams.getByRole('link', { name: 'Boutique' })).toBeVisible()
		expect(teams.queryByRole('link', { name: 'Ventes' })).toBeNull()

		await userEvent.click(
			screen.getByRole('button', { name: 'Créer une équipe' }),
		)
		const dialog = within(
			await screen.findByRole('dialog', {
				name: 'Créer une équipe dans Exemple',
			}),
		)
		const submit = dialog.getByRole('button', { name: "Créer l'équipe" })
		const name = await dialog.findByLabelText("Nom de l'équipe")
		await expectAccessible()
		await userEvent.click(submit)
		expect(await dialog.findAllByText('Donne un nom.')).toHaveLength(2)
		expect(
			dialog.getByText("Choisis qui est responsable de l'équipe."),
		).toBeVisible()
		await waitFor(() => expect(name).toHaveFocus())

		await userEvent.type(name, 'Données')
		await userEvent.type(
			dialog.getByLabelText('Nom du premier projet'),
			'Plans',
		)
		await userEvent.selectOptions(
			dialog.getByLabelText('Responsable'),
			'Karim Haddad',
		)
		await userEvent.click(submit)
		expect(
			await dialog.findByText('Une équipe porte déjà ce nom.'),
		).toBeVisible()
		expect(name).toHaveFocus()
		await userEvent.clear(name)
		await userEvent.type(name, 'Atelier')
		await userEvent.click(submit)

		await heading('Atelier')
		expect(router.state.location.pathname).toBe(
			'/organizations/exemple/teams/atelier',
		)
		expect(await screen.findByRole('textbox', { name: 'Mémoire' })).toHaveValue(
			'16',
		)
		await userEvent.click(
			screen.getByRole('button', { name: /Changer de projet/ }),
		)
		expect(await screen.findByRole('link', { name: /Plans/ })).toBeVisible()
	})

	it('shows it to a member, without anything to change', async () => {
		renderApp('/organizations/exemple', { accountId: 'lea.martin' })

		expect(await screen.findByText(/^32\sGo à répartir$/)).toBeVisible()
		const teams = within(await section('Équipes'))
		await teams.findByRole('heading', { name: 'Données' })
		expect(teams.queryByRole('link', { name: 'Données' })).toBeNull()
		expect(
			await screen.findByRole('row', { name: /^Karim Haddad .*Responsable/ }),
		).toBeVisible()
		const main = within(screen.getByRole('main'))
		expect(main.queryAllByRole('button')).toEqual([])
		expect(main.queryAllByRole('combobox')).toEqual([])
		await expectAccessible()
	})

	it('hides the organizations one does not belong to', async () => {
		renderApp('/organizations/exemple-labo', { accountId: 'karim.haddad' })

		await heading('Page introuvable')
	})

	it('says what to do first when it is empty', async () => {
		await createOrganization('Fabrique')

		expect(
			await screen.findByText(/^Donne un quota à cette organisation/),
		).toBeVisible()
		expect(await screen.findByText(/Crée la première/)).toBeVisible()
		expect(await screen.findByText(/Ajoute un responsable/)).toBeVisible()
		expect(
			await screen.findByText('0 équipe, 0 projet, 0 membre.'),
		).toBeVisible()
		await expectAccessible()

		await userEvent.click(
			screen.getByRole('button', { name: 'Ajouter un membre' }),
		)
		const dialog = within(
			await screen.findByRole('dialog', {
				name: 'Ajouter un membre à Fabrique',
			}),
		)
		await userEvent.selectOptions(
			await dialog.findByLabelText('Personne'),
			'Marc Lefort',
		)
		expect(dialog.getByRole('radio', { name: 'Responsable' })).toBeChecked()
		await expectAccessible()
		await userEvent.click(dialog.getByRole('button', { name: 'Ajouter' }))

		expect(
			await screen.findByText('Marc Lefort a rejoint Fabrique.'),
		).toBeInTheDocument()
		expect(
			await screen.findByRole('combobox', { name: 'Rôle de Marc Lefort' }),
		).toHaveValue('owner')
	})

	it('changes a role, and says when nobody is in charge anymore', async () => {
		renderApp('/organizations/exemple')
		const roleOf = (person: string) =>
			screen.findByRole('combobox', { name: `Rôle de ${person}` })

		await userEvent.selectOptions(await roleOf('Marc Lefort'), 'Responsable')
		await waitFor(async () =>
			expect(await roleOf('Marc Lefort')).toHaveValue('owner'),
		)
		expect(
			await screen.findByText('Rôle de Marc Lefort : Responsable.'),
		).toBeInTheDocument()
		expect(screen.queryByText(/n'a pas de responsable/)).toBeNull()

		await userEvent.selectOptions(await roleOf('Marc Lefort'), 'Membre')
		await userEvent.selectOptions(await roleOf('Karim Haddad'), 'Membre')
		expect(await screen.findByText(/n'a pas de responsable/)).toBeVisible()
	})

	it('does not let an owner change their own role', async () => {
		renderApp('/organizations/exemple', { accountId: 'karim.haddad' })

		await screen.findByRole('combobox', { name: 'Rôle de Marc Lefort' })
		expect(
			screen.queryByRole('combobox', { name: 'Rôle de Karim Haddad' }),
		).toBeNull()
	})

	it('renames it everywhere, without changing its address', async () => {
		const { router } = renderApp('/organizations/exemple', {
			accountId: 'karim.haddad',
		})
		const open = await screen.findByRole('button', { name: 'Renommer' })
		await userEvent.click(open)
		const dialog = within(
			await screen.findByRole('dialog', { name: 'Renommer Exemple' }),
		)
		const name = dialog.getByLabelText("Nom de l'organisation")
		const submit = dialog.getByRole('button', { name: 'Renommer' })
		expect(name).toHaveValue('Exemple')
		expect(submit).toBeDisabled()
		await expectAccessible()

		await userEvent.clear(name)
		await userEvent.type(name, 'Exemple labo')
		await userEvent.click(submit)
		expect(
			await dialog.findByText('Une organisation porte déjà ce nom.'),
		).toBeVisible()
		expect(name).toHaveFocus()

		await userEvent.clear(name)
		await userEvent.type(name, 'Atelier{Enter}')

		await heading('Atelier')
		expect(router.state.location.pathname).toBe('/organizations/exemple')
		expect(
			screen.getByText("L'organisation s'appelle maintenant Atelier."),
		).toBeInTheDocument()
		expect(
			await screen.findByRole('link', { name: /^Atelier/ }),
		).toBeInTheDocument()
		await waitFor(() => expect(open).toHaveFocus())
		await waitFor(() => expect(document.title).toBe('Atelier · Calada'))
	})

	it('removes a member and says what they lose', async () => {
		renderApp('/organizations/exemple')
		await userEvent.click(
			await screen.findByRole('button', { name: 'Retirer Nadia Cherif' }),
		)
		const dialog = within(
			await screen.findByRole('dialog', {
				name: 'Retirer Nadia Cherif ?',
			}),
		)
		expect(
			await dialog.findByText("Elle quitte aussi l'équipe Données."),
		).toBeVisible()
		await expectAccessible()
		await userEvent.click(
			dialog.getByRole('button', { name: "Retirer de l'organisation" }),
		)

		expect(
			await screen.findByText("Nadia Cherif n'est plus membre."),
		).toBeInTheDocument()
		await waitFor(() =>
			expect(screen.queryByRole('row', { name: /Nadia Cherif/ })).toBeNull(),
		)
		expect(
			await screen.findByText('3 équipes, 4 projets, 16 membres.'),
		).toBeVisible()
		expect(await screen.findByText('8 membres, 14 services')).toBeVisible()
		await waitFor(() =>
			expect(
				screen.getByRole('button', { name: 'Ajouter un membre' }),
			).toHaveFocus(),
		)
	})

	it('tells someone without an organization whom to ask', async () => {
		renderApp('/organizations/exemple')
		await userEvent.click(
			await screen.findByRole('button', { name: 'Retirer Léa Martin' }),
		)
		await userEvent.click(
			await screen.findByRole('button', { name: "Retirer de l'organisation" }),
		)
		await screen.findByText("Léa Martin n'est plus membre.")
		await userEvent.click(
			screen.getByRole('button', { name: /^Samira Benali/ }),
		)
		await userEvent.click(
			await screen.findByRole('menuitemradio', { name: 'Léa Martin' }),
		)

		await heading('Aucune organisation')
		expect(screen.getByText(/Demande à l'équipe infra/)).toBeVisible()
		await expectAccessible()
	})

	it('does not leave a team without anyone in charge', async () => {
		renderApp('/organizations/exemple', { accountId: 'karim.haddad' })
		await userEvent.click(
			await screen.findByRole('button', { name: 'Retirer Marc Lefort' }),
		)
		const dialog = within(await screen.findByRole('dialog'))

		expect(await dialog.findByText(/^Impossible pour l'instant/)).toBeVisible()
		expect(
			dialog.queryByRole('button', { name: "Retirer de l'organisation" }),
		).toBeNull()
		await expectAccessible()
		await userEvent.click(dialog.getByRole('link', { name: 'Données' }))
		await heading('Données')
	})

	it('deletes an organization that has no team', async () => {
		const { router } = await createOrganization('Fabrique')
		await userEvent.click(
			await screen.findByRole('button', { name: "Supprimer l'organisation" }),
		)
		const dialog = within(
			await screen.findByRole('dialog', { name: 'Supprimer Fabrique ?' }),
		)
		await expectAccessible()
		await userEvent.click(
			dialog.getByRole('button', { name: "Supprimer l'organisation" }),
		)

		await heading("Vue d'ensemble")
		expect(router.state.location.pathname).toBe('/infra')
		await screen.findByRole('rowheader', { name: /^Exemple Labo/ })
		expect(screen.queryByText('Fabrique')).toBeNull()
	})

	it('keeps an organization that has teams, and says why', async () => {
		renderApp('/organizations/exemple')

		expect(
			await screen.findByText(/sans équipe peut être supprimée/),
		).toHaveTextContent('Exemple a 3 équipes.')
		expect(
			screen.queryByRole('button', { name: "Supprimer l'organisation" }),
		).toBeNull()
	})

	it('leaves the deletion to the infra team, and oneself in place', async () => {
		renderApp('/organizations/exemple', { accountId: 'karim.haddad' })

		await screen.findByRole('button', { name: 'Retirer Marc Lefort' })
		expect(
			screen.queryByRole('button', { name: 'Retirer Karim Haddad' }),
		).toBeNull()
		expect(screen.queryByText(/peut être supprimée/)).toBeNull()
	})

	it('retries each part that fails', async () => {
		renderApp('/organizations/exemple', { network: 'failing' })
		await userEvent.click(
			await screen.findByRole('button', { name: 'Réessayer' }),
		)

		await heading('Exemple')
		await screen.findByText("Le quota n'est pas arrivé.")
		await screen.findByText('Les équipes ne sont pas arrivées.')
		const members = within(await section('Membres'))
		await members.findByText('Les membres ne sont pas arrivés.')
		await expectAccessible()
		await userEvent.click(members.getByRole('button', { name: 'Réessayer' }))

		await userEvent.selectOptions(
			await members.findByRole('combobox', { name: 'Rôle de Marc Lefort' }),
			'Responsable',
		)
		expect(
			await members.findByText("Le rôle n'a pas changé. Réessaie."),
		).toBeVisible()
	})

	it('shows skeletons while it loads', async () => {
		renderApp('/organizations/exemple', { network: 'slow' })

		await heading('Exemple')
		expect(
			await screen.findByText('Chargement des membres'),
		).toBeInTheDocument()
		await expectAccessible()
	})
})
