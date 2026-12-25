import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { expectAccessible } from '#/app/testing/expect-accessible'
import { renderApp } from '#/app/testing/render-app'

const heading = (name: string) =>
	screen.findByRole('heading', { level: 1, name })

const mainNavigation = () =>
	screen.getByRole('navigation', { name: 'Navigation principale' })

describe('console layout', () => {
	it('opens the current project from the root address', async () => {
		const { router } = renderApp('/')

		await heading('Boutique')
		expect(router.state.location.pathname).toBe('/projects/boutique')
		await expectAccessible()
	})

	it.each([
		['Créer un service', '/projects/boutique/create'],
		['Bases de données', '/projects/boutique/services?type=db'],
		['Stockage', '/projects/boutique/services?type=storage'],
		['Applications', '/projects/boutique/services?type=app'],
		["Vue d'ensemble", '/infra'],
		['Équipes et quotas', '/organizations/exemple'],
		["Journal de l'organisation", '/organizations/exemple/audit'],
		['Journal', '/infra/audit'],
	])('goes to %s and marks it as the current page', async (name, href) => {
		const { router } = renderApp('/projects/boutique')

		await screen.findByRole('navigation', { name: 'Navigation principale' })
		await userEvent.click(
			within(mainNavigation()).getByRole('link', {
				name: new RegExp(`^${name}\\W*\\d*$`),
			}),
		)

		await expect.poll(() => router.state.location.href).toBe(href)
		await expect
			.poll(() =>
				within(mainNavigation())
					.getAllByRole('link', { current: 'page' })
					.map((link) => link.textContent?.replace(/\d+$/, '')),
			)
			.toEqual([name])
	})

	it('keeps the teams entry current on the page of another team', async () => {
		renderApp('/organizations/exemple/teams/donnees')

		await heading('Données')
		expect(
			within(mainNavigation()).getByRole('link', { current: true }),
		).toHaveTextContent('Équipes et quotas')
	})

	it('hides the infrastructure from developers', async () => {
		renderApp('/projects/boutique', { accountId: 'lea.martin' })

		await heading('Boutique')
		expect(screen.getByText('Léa Martin')).toBeVisible()
		expect(screen.queryByRole('link', { name: 'Journal' })).toBeNull()
	})

	it('refuses the infrastructure addresses to developers', async () => {
		renderApp('/infra/audit', { accountId: 'lea.martin' })

		await heading('Accès refusé')
		await expectAccessible()
	})

	it('switches between the sample accounts', async () => {
		renderApp('/infra')

		await userEvent.click(
			await screen.findByRole('button', { name: /Samira Benali/ }),
		)
		await expectAccessible()
		await userEvent.click(
			await screen.findByRole('menuitemradio', { name: 'Léa Martin' }),
		)

		await heading('Accès refusé')
		expect(screen.getByRole('button', { name: /Léa Martin/ })).toBeVisible()
	})

	it('switches organization and keeps its project on the infra pages', async () => {
		const { router } = renderApp('/projects/boutique')
		const trail = () =>
			within(screen.getByRole('navigation', { name: "Fil d'Ariane" }))

		await userEvent.click(
			await screen.findByRole('button', { name: /Changer d'organisation/ }),
		)
		await expectAccessible()
		await userEvent.click(
			await screen.findByRole('link', { name: /Exemple Labo.*2 projets/ }),
		)
		await heading('Exemple Labo')
		expect(router.state.location.pathname).toBe('/organizations/exemple-labo')
		expect(trail().getByText('Prototype')).toBeVisible()

		await userEvent.click(screen.getByRole('link', { name: 'Journal' }))
		await heading('Journal')
		expect(trail().getByText('Prototype')).toBeVisible()
	})

	it('creates an empty organization and opens its page', async () => {
		const { router } = renderApp('/projects/boutique')
		await userEvent.click(
			await screen.findByRole('button', { name: /Changer d'organisation/ }),
		)
		await userEvent.click(
			await screen.findByRole('button', { name: 'Créer une organisation' }),
		)
		const dialog = within(
			await screen.findByRole('dialog', { name: 'Créer une organisation' }),
		)
		const name = dialog.getByLabelText("Nom de l'organisation")
		const submit = dialog.getByRole('button', { name: "Créer l'organisation" })
		await expectAccessible()

		await userEvent.click(submit)
		expect(await dialog.findByText('Donne un nom.')).toBeVisible()
		await waitFor(() => expect(name).toHaveFocus())
		await userEvent.type(name, 'exemple')
		await userEvent.click(submit)
		expect(
			await dialog.findByText('Une organisation porte déjà ce nom.'),
		).toBeVisible()
		await userEvent.clear(name)
		await userEvent.type(name, 'Fabrique{Enter}')

		await heading('Fabrique')
		expect(router.state.location.pathname).toBe('/organizations/fabrique')
		expect(screen.queryByRole('dialog')).toBeNull()
		expect(
			within(mainNavigation()).queryByRole('link', {
				name: 'Accueil du projet',
			}),
		).toBeNull()
		expect(
			screen.queryByRole('button', { name: /Changer de projet/ }),
		).toBeNull()
		await expectAccessible()

		await userEvent.click(
			screen.getByRole('button', { name: /Changer d'organisation/ }),
		)
		expect(
			await screen.findByRole('link', { name: /Fabrique.*0 projet/ }),
		).toBeVisible()
	})

	it('leaves the creation of an organization to the infra team', async () => {
		renderApp('/projects/boutique', { accountId: 'karim.haddad' })

		await heading('Boutique')
		expect(
			screen.queryByRole('button', { name: /Changer d'organisation/ }),
		).toBeNull()
		expect(
			screen.getByRole('link', { name: "Journal de l'organisation" }),
		).toBeVisible()
		expect(screen.queryByRole('link', { name: "Vue d'ensemble" })).toBeNull()
	})

	it('searches a project and opens the first result with the keyboard', async () => {
		renderApp('/projects/boutique')

		await userEvent.click(
			await screen.findByRole('button', { name: /Changer de projet/ }),
		)
		const menu = await screen.findByRole('dialog', { name: 'Projets' })
		expect(
			within(menu)
				.getAllByRole('link')
				.map((link) => link.textContent),
		).toEqual([
			'BoutiqueProduit web',
			'VentesDonnées',
			'EntrepôtDonnées',
			'IntranetInterne',
		])

		await userEvent.keyboard('xyz')
		expect(within(menu).getByRole('status')).toHaveTextContent(
			'Aucun projet à ce nom.',
		)
		await userEvent.keyboard('{Backspace>3/}vent{Enter}')

		await heading('Ventes')
		expect(screen.queryByRole('dialog')).toBeNull()
	})

	it('moves through the results with the arrow keys', async () => {
		renderApp('/projects/boutique')

		await userEvent.click(
			await screen.findByRole('button', { name: /Changer de projet/ }),
		)
		const menu = await screen.findByRole('dialog', { name: 'Projets' })
		const links = within(menu).getAllByRole('link')
		await userEvent.keyboard('{ArrowDown}'.repeat(links.length))
		expect(links.at(-1)).toHaveFocus()
		await userEvent.keyboard('{ArrowDown}')
		expect(screen.getByRole('textbox')).toHaveFocus()
		await userEvent.keyboard('{Escape}')
		expect(screen.queryByRole('dialog')).toBeNull()
	})

	it('counts the services and shows the memory left in the menu', async () => {
		renderApp('/infra')

		expect(
			await screen.findByRole('link', { name: /^Bases de données\W*2$/ }),
		).toBeVisible()
		const quota = await screen.findByRole('link', {
			name: /Quota de Produit web/,
		})
		expect(quota).toHaveTextContent('12 Go de mémoire libres')

		await userEvent.click(quota)
		await heading('Boutique')
	})

	it('finds a service by its name', async () => {
		const { router } = renderApp('/projects/boutique')

		await screen.findByRole('link', { name: /catalogue-db/ })
		await userEvent.keyboard('{Meta>}k{/Meta}catalogue{Enter}')

		await heading('catalogue-db')
		expect(router.state.location.pathname).toBe(
			'/projects/boutique/services/catalogue-db',
		)
	})

	it.each(['{Meta>}k{/Meta}', '{Control>}k{/Control}'])(
		'opens the search with %s and goes to a page',
		async (shortcut) => {
			const { router } = renderApp('/projects/boutique')

			await heading('Boutique')
			await userEvent.keyboard(shortcut)
			await screen.findByRole('dialog', { name: 'Rechercher' })
			await expectAccessible()
			await userEvent.keyboard('equipes{Enter}')

			await heading('Exemple')
			expect(router.state.location.pathname).toBe('/organizations/exemple')
			expect(screen.queryByRole('dialog')).toBeNull()
		},
	)

	it('finds the projects of every organization', async () => {
		renderApp('/projects/boutique')

		await userEvent.click(
			await screen.findByRole('button', { name: 'Rechercher' }),
		)
		await userEvent.keyboard('proto{Enter}')

		await heading('Prototype')
	})

	it('keeps the infrastructure out of the search for developers', async () => {
		renderApp('/projects/boutique', { accountId: 'lea.martin' })

		await userEvent.click(
			await screen.findByRole('button', { name: 'Rechercher' }),
		)
		await userEvent.keyboard('journal')

		expect(
			within(screen.getByRole('dialog')).getByRole('status'),
		).toHaveTextContent('Aucun résultat.')
	})

	it('shows a single organization without a switcher', async () => {
		renderApp('/projects/boutique', { accountId: 'lea.martin' })

		await heading('Boutique')
		expect(
			screen.queryByRole('button', { name: /Changer d'organisation/ }),
		).toBeNull()
		await userEvent.click(
			within(
				screen.getByRole('navigation', { name: "Fil d'Ariane" }),
			).getByRole('link', { name: /Exemple/ }),
		)
		await heading('Exemple')
	})

	it('hides the projects of other organizations', async () => {
		renderApp('/projects/prototype', { accountId: 'lea.martin' })

		await heading('Page introuvable')
	})

	it('offers no sample account in production', async () => {
		renderApp('/projects/boutique', { production: true })

		await heading('Boutique')
		expect(screen.getByText('Samira Benali')).toBeVisible()
		expect(screen.queryByRole('button', { name: /Samira Benali/ })).toBeNull()
	})

	it.each(['/projects/inconnu', '/nulle-part'])(
		'says that %s does not exist',
		async (path) => {
			renderApp(path)

			await heading('Page introuvable')
			expect(mainNavigation()).toBeVisible()
		},
	)

	it('shows a skeleton while the session loads', async () => {
		renderApp('/projects/boutique', { network: 'slow' })

		expect(await screen.findByRole('status')).toHaveTextContent(
			'Chargement de la console',
		)
		await heading('Boutique')
	})

	it('recovers from a failed session after a retry', async () => {
		renderApp('/projects/boutique', { network: 'failing' })

		await heading('La console ne répond pas')
		await expectAccessible()
		await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }))

		await heading('Boutique')
	})

	it('opens the menu in a panel and closes it after navigating', async () => {
		const { router } = renderApp('/projects/boutique')

		await userEvent.click(
			await screen.findByRole('button', { name: 'Ouvrir le menu' }),
		)
		const panel = await screen.findByRole('dialog')
		await expectAccessible()
		await userEvent.click(within(panel).getByRole('link', { name: 'Journal' }))

		await heading('Journal')
		expect(screen.queryByRole('dialog')).toBeNull()

		router.history.back()
		await heading('Boutique')
		expect(screen.queryByRole('dialog')).toBeNull()
	})
})
