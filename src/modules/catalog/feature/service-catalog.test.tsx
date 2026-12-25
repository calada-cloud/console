import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { expectAccessible } from '#/app/testing/expect-accessible'
import { renderApp } from '#/app/testing/render-app'

const section = (name: RegExp) => screen.findByRole('region', { name })
const searchField = () =>
	screen.findByRole('textbox', { name: 'Rechercher un service' })
const category = (name: RegExp) => screen.findByRole('button', { name })

describe('service catalog', () => {
	it('opens only the available services', async () => {
		renderApp('/projects/boutique/create')

		const all = await section(/^Tous les services 12/)
		expect(within(all).getAllByRole('listitem')).toHaveLength(12)
		expect(
			within(all)
				.getAllByRole('link')
				.map((link) => link.getAttribute('href')),
		).toEqual([
			'/projects/boutique/create/db',
			'/projects/boutique/create/app',
			'/projects/boutique/create/storage',
		])
		expect(within(all).getAllByText('Bientôt')).toHaveLength(7)
		expect(within(all).getAllByText('Sur demande')).toHaveLength(2)
		expect(
			within(await section(/^Disponibles/)).getAllByRole('link'),
		).toHaveLength(3)
		await expectAccessible()
	})

	it('finds a service from a need and keeps the search in the URL', async () => {
		const { router } = renderApp('/projects/boutique/create?category=ai')
		await section(/^IA 2/)

		await userEvent.type(await searchField(), 'envoyer des messages')

		const results = await section(/^Résultats 1/)
		expect(await searchField()).toHaveValue('envoyer des messages')
		expect(within(results).getByText('File de messages')).toBeVisible()
		expect(screen.queryByText('Disponibles maintenant')).not.toBeInTheDocument()
		expect(screen.getByText('1 service trouvé')).toBeInTheDocument()
		expect(router.state.location.search).toEqual({
			search: 'envoyer des messages',
		})
		await expectAccessible()

		await userEvent.click(screen.getByRole('button', { name: 'Effacer' }))
		await section(/^Tous les services 12/)
		expect(await searchField()).toHaveValue('')
		expect(await searchField()).toHaveFocus()
	})

	it('opens a shared search with its category', async () => {
		renderApp('/projects/boutique/create?search=image&category=storage')

		expect(await searchField()).toHaveValue('image')
		expect(await category(/^Stockage 2/)).toHaveAttribute(
			'aria-pressed',
			'true',
		)
		const results = await section(/^Résultats 2/)
		expect(within(results).getByText("Registre d'images")).toBeVisible()
	})

	it('empties the search when the menu opens the catalog again', async () => {
		renderApp('/projects/boutique/create?search=kafka')
		await section(/^Résultats 1/)

		await userEvent.click(
			within(
				await screen.findByRole('navigation', {
					name: 'Navigation principale',
				}),
			).getByRole('link', { name: 'Créer un service' }),
		)

		await section(/^Tous les services 12/)
		await waitFor(async () => expect(await searchField()).toHaveValue(''))
	})

	it('filters by category and ignores an unknown one', async () => {
		const { router } = renderApp('/projects/boutique/create?category=other')
		await section(/^Tous les services 12/)

		await userEvent.click(await category(/^Messagerie 2/))

		const messaging = await section(/^Messagerie 2/)
		expect(within(messaging).getAllByRole('listitem')).toHaveLength(2)
		expect(router.state.location.search).toEqual({ category: 'messaging' })
	})

	it('says what to do when nothing matches', async () => {
		renderApp('/projects/boutique/create?search=blockchain')

		expect(await screen.findByText(/Aucun service ne correspond/)).toBeVisible()
		await expectAccessible()
	})

	it('loads, fails and recovers', async () => {
		renderApp('/projects/boutique/create', { network: 'failing' })
		await userEvent.click(
			await screen.findByRole('button', { name: 'Réessayer' }),
		)

		await screen.findByText("Le catalogue n'est pas arrivé.")
		const main = screen.getByRole('main')
		await expectAccessible()
		await userEvent.click(
			within(main).getByRole('button', { name: 'Réessayer' }),
		)

		expect(await section(/^Tous les services 12/)).toBeVisible()
	})
})
