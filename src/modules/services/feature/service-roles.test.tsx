import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { expectAccessible } from '#/app/testing/expect-accessible'
import { renderApp } from '#/app/testing/render-app'

const title = (name: string) =>
	screen.findByRole('heading', { level: 1, name }, { timeout: 3000 })
const reader = { accountId: 'paul.girard' } as const
const notice =
	/Tu as le rôle « Lecture » dans l'équipe Produit web : tu vois les services sans pouvoir les modifier\./

const main = () => within(screen.getByRole('main'))

describe('someone who only reads', () => {
	it.each(['/projects/boutique', '/projects/boutique/services'])(
		'sees the services on %s, and no way to create one',
		async (path) => {
			renderApp(path, reader)

			expect(
				await screen.findByRole('link', { name: /boutique-db/ }),
			).toBeVisible()
			expect(screen.getByText(notice)).toBeVisible()
			expect(screen.queryByRole('link', { name: /Créer/ })).toBeNull()
			await expectAccessible()
		},
	)

	it('reads a database, its usage and its access, without any action', async () => {
		renderApp('/projects/boutique/services/boutique-db', reader)

		await title('boutique-db')
		expect(screen.getByText(notice)).toBeVisible()
		expect(
			main()
				.getAllByRole('columnheader')
				.map((header) => header.textContent),
		).toEqual(['Qui', 'Droit', 'Dernier accès'])
		expect(
			main()
				.queryAllByRole('button')
				.map((button) => button.textContent),
		).toEqual([])
		expect(main().getByText(/il te faut un accès à ton nom/)).toBeVisible()
		await expectAccessible()
	})

	it('finds no page to create a service in the search', async () => {
		renderApp('/projects/boutique', reader)

		await userEvent.click(
			await screen.findByRole('button', { name: 'Rechercher' }),
		)
		const search = within(await screen.findByRole('dialog'))
		expect(
			await search.findByRole('link', { name: /Accueil du projet/ }),
		).toBeVisible()
		expect(search.queryByRole('link', { name: /Créer/ })).toBeNull()
	})

	it('sees a deleted service without being able to recover it', async () => {
		renderApp('/projects/boutique/services/photos-produits', {
			accountId: 'lea.martin',
		})
		await title('photos-produits')
		await userEvent.click(
			screen.getByRole('button', { name: 'Supprimer le stockage' }),
		)
		const dialog = within(await screen.findByRole('dialog'))
		await userEvent.type(dialog.getByRole('textbox'), 'photos-produits')
		await userEvent.click(
			dialog.getByRole('button', { name: 'Supprimer le stockage' }),
		)
		await screen.findByRole('button', { name: 'Récupérer photos-produits' })

		await userEvent.click(screen.getByRole('button', { name: /Léa Martin/ }))
		await userEvent.click(
			await screen.findByRole('menuitemradio', { name: 'Paul Girard' }),
		)

		expect(await screen.findByText(notice)).toBeVisible()
		const deleted = within(
			await screen.findByRole('region', { name: /^Services supprimés/ }),
		)
		expect(deleted.getByRole('listitem')).toHaveTextContent(/^photos-produits/)
		expect(deleted.queryByRole('button')).toBeNull()
		expect(screen.getByText('Aucun stockage dans ce projet.')).toBeVisible()
		await expectAccessible()
	})

	it.each(['create', 'create/db'])(
		'cannot open /projects/boutique/%s',
		async (page) => {
			renderApp(`/projects/boutique/${page}`, reader)

			await title('Accès refusé')
			await expectAccessible()
		},
	)
})

describe('a developer of the team', () => {
	it('keeps every action', async () => {
		renderApp('/projects/boutique/services/boutique-db', {
			accountId: 'lea.martin',
		})

		await title('boutique-db')
		for (const name of [
			'Changer de taille',
			'Donner un accès',
			'Restaurer une copie',
			'Supprimer la base',
		])
			expect(screen.getByRole('button', { name })).toBeVisible()
		expect(screen.queryByText(notice)).toBeNull()
	})
})
