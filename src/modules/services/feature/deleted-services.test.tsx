import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { expectAccessible } from '#/app/testing/expect-accessible'
import { renderApp } from '#/app/testing/render-app'

const title = (name: string) =>
	screen.findByRole('heading', { level: 1, name }, { timeout: 3000 })
const section = () =>
	screen.findByRole('region', { name: /^Services supprimés/ })
const click = async (name: string) =>
	userEvent.click(await screen.findByRole('button', { name }))

async function deleteDatabase() {
	await title('boutique-db')
	await click('Supprimer la base')
	const dialog = within(await screen.findByRole('dialog'))
	await userEvent.type(dialog.getByRole('textbox'), 'boutique-db')
	await userEvent.click(
		dialog.getByRole('button', { name: 'Supprimer la base' }),
	)
	await title('Bases de données')
}

describe('deleted services', () => {
	it('recovers a database, then opens it without any access', async () => {
		const { router } = renderApp('/projects/boutique/services/boutique-db')
		await deleteDatabase()

		const deleted = within(await section())
		expect(deleted.getByRole('listitem')).toHaveTextContent(
			/^boutique-db · Base de données ?Supprimée le \d.* à .*, récupérable jusqu'au \d.* à .*\.Récupérer$/,
		)
		await expectAccessible()
		await userEvent.click(
			deleted.getByRole('button', { name: 'Récupérer boutique-db' }),
		)
		const dialog = within(
			await screen.findByRole('dialog', { name: 'Récupérer boutique-db ?' }),
		)
		expect(dialog.getByText(/Personne n'y aura accès/)).toBeVisible()
		await expectAccessible()
		await userEvent.click(dialog.getByRole('button', { name: 'Récupérer' }))

		await title('boutique-db')
		expect(router.state.location.pathname).toBe(
			'/projects/boutique/services/boutique-db',
		)
		expect(await screen.findByText('Démarre')).toBeVisible()
		expect(
			await screen.findByText("Personne n'a encore accès à ce service."),
		).toBeVisible()
		expect(
			screen.getByText('Base PostgreSQL 18, créée par Léa Martin.'),
		).toBeVisible()

		await router.navigate({
			to: '/projects/$project',
			params: { project: 'boutique' },
		})
		expect(
			await screen.findByText(/a récupéré la base boutique-db/),
		).toBeVisible()
	})

	it('never shows the access from before the deletion', async () => {
		renderApp('/projects/boutique/services/boutique-db', { network: 'slow' })
		await deleteDatabase()
		await click('Récupérer boutique-db')
		await click('Récupérer')

		await waitFor(
			() =>
				expect(
					screen.queryByText('Bases de données', { selector: 'h1' }),
				).toBeNull(),
			{ timeout: 3000 },
		)
		expect(screen.queryByText(/envoi-mails/)).toBeNull()
		await title('boutique-db')
		expect(
			screen.getByText("Personne n'a encore accès à ce service."),
		).toBeVisible()
	})

	it('shows the deleted services of the type of the page', async () => {
		const { router } = renderApp('/projects/boutique/services/boutique-db')
		await deleteDatabase()
		await section()

		await router.navigate({
			to: '/projects/$project/services',
			params: { project: 'boutique' },
			search: { type: 'storage' },
		})
		await title('Stockage')
		expect(
			screen.queryByRole('region', { name: /^Services supprimés/ }),
		).toBeNull()

		await router.navigate({
			to: '/projects/$project/services',
			params: { project: 'boutique' },
		})
		await title('Services')
		expect(
			within(await section()).getByRole('button', {
				name: 'Récupérer boutique-db',
			}),
		).toBeVisible()
	})

	it('says when the list or the recovery fails, then succeeds', async () => {
		renderApp('/projects/boutique/services/boutique-db', { network: 'failing' })
		await click('Réessayer')
		await screen.findByRole('navigation', { name: 'Navigation principale' })
		await click('Réessayer')
		await title('boutique-db')
		await click('Supprimer la base')
		const deletion = within(await screen.findByRole('dialog'))
		await userEvent.type(deletion.getByRole('textbox'), 'boutique-db')
		const submit = deletion.getByRole('button', { name: 'Supprimer la base' })
		await userEvent.click(submit)
		await deletion.findByRole('alert')
		await userEvent.click(submit)
		await title('Bases de données')

		const deleted = within(await section())
		expect(await deleted.findByRole('alert')).toHaveTextContent(
			'Les services supprimés ne sont pas arrivés.',
		)
		await expectAccessible()
		await userEvent.click(deleted.getByRole('button', { name: 'Réessayer' }))
		await click('Récupérer boutique-db')
		const dialog = within(await screen.findByRole('dialog'))
		const recover = dialog.getByRole('button', { name: 'Récupérer' })
		await userEvent.click(recover)
		expect(await dialog.findByRole('alert')).toHaveTextContent(
			"Le service n'a pas été récupéré. Réessaie.",
		)

		await userEvent.click(recover)
		await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
		await title('boutique-db')
	})
})
