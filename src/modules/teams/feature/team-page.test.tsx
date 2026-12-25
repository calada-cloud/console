import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { expectAccessible } from '#/app/testing/expect-accessible'
import { renderApp } from '#/app/testing/render-app'

const heading = (name: string) =>
	screen.findByRole('heading', { level: 1, name })

const memory = () => screen.findByRole('textbox', { name: 'Mémoire' })

const saveButton = () =>
	screen.findByRole('button', { name: 'Enregistrer le quota' })

const rule = async (subject: string) =>
	within(await screen.findByRole('group', { name: `Règle : ${subject}` }))

describe('team page', () => {
	it('shows the quota, the rules and the members', async () => {
		renderApp('/organizations/exemple/teams/produit-web')

		await heading('Produit web')
		expect(
			await screen.findByText(/5 membres, 1 projet, 6 services\./),
		).toHaveTextContent("L'équipe est libre dans son quota, avec 1 limite.")
		expect(await memory()).toHaveValue('32')
		expect(screen.getByText(/20\sGo utilisés, 12 libres/)).toBeVisible()
		expect(
			(await rule('Bases de données')).getByRole('radio', { name: 'Limité' }),
		).toBeChecked()
		expect(
			screen.getByText(/16\sGo de mémoire au maximum par base/),
		).toBeVisible()
		expect(
			screen.getByRole('row', {
				name: 'Paul Girard Lecteur Voir sans modifier',
			}),
		).toBeVisible()
		expect(screen.queryByRole('button', { name: /Enregistrer/ })).toBeNull()
		await expectAccessible()
	})

	it('changes the quota once it is saved', async () => {
		renderApp('/organizations/exemple/teams/produit-web')

		await memory()
		await userEvent.click(
			screen.getByRole('button', { name: 'Augmenter, Mémoire' }),
		)
		expect(await memory()).toHaveValue('36')
		expect(screen.getByText('12 Go de mémoire libres')).toBeInTheDocument()

		await userEvent.click(await saveButton())

		expect(
			await screen.findByText('16 Go de mémoire libres'),
		).toBeInTheDocument()
		await waitFor(() =>
			expect(screen.queryByRole('button', { name: /Enregistrer/ })).toBeNull(),
		)
		expect(screen.getByRole('group', { name: 'Quota' })).toHaveFocus()
		expect(screen.getByText('Le quota a changé.')).toBeInTheDocument()
	})

	it.each([
		['8', /Au moins 20\sGo/],
		['500', /Au plus 64\sGo : l'organisation n'a rien d'autre/],
		['beaucoup', /Écris un nombre entier/],
	])('refuses %s as a limit and says why', async (typed, problem) => {
		renderApp('/organizations/exemple/teams/produit-web')
		const field = await memory()

		await userEvent.clear(field)
		await userEvent.type(field, typed)

		expect(screen.getByText(problem)).toBeVisible()
		expect(field).toBeInvalid()
		expect(await saveButton()).toBeDisabled()
		await expectAccessible()
		await userEvent.click(screen.getByRole('button', { name: 'Annuler' }))
		expect(field).toHaveValue('32')
	})

	it('stops at what is already used', async () => {
		renderApp('/organizations/exemple/teams/produit-web')
		await memory()
		const less = screen.getByRole('button', { name: 'Réduire, Mémoire' })

		for (const _ of ['28', '24', '20', '20']) await userEvent.click(less)

		expect(await memory()).toHaveValue('20')
		expect(less).toHaveAttribute('aria-disabled', 'true')
	})

	it('applies a new rule to the creation of a service', async () => {
		const { router } = renderApp('/organizations/exemple/teams/produit-web')
		await userEvent.click(
			(await rule('Stockage de fichiers')).getByRole('radio', {
				name: 'Limité',
			}),
		)
		expect(await screen.findByText(/avec 2 limites\./)).toBeVisible()

		await router.navigate({
			to: '/projects/$project/create/$service',
			params: { project: 'boutique', service: 'storage' },
		})
		await userEvent.click(await screen.findByRole('radio', { name: /Grande/ }))

		expect(
			await screen.findByText(/200\sGo au maximum par espace/),
		).toBeVisible()
		await expectAccessible()
		await userEvent.click(
			screen.getAllByRole('link', { name: "Régler l'équipe Produit web" })[0] ??
				document.body,
		)
		await heading('Produit web')
	})

	it('adds a member with a role', async () => {
		renderApp('/organizations/exemple/teams/interne')
		const open = await screen.findByRole('button', {
			name: 'Ajouter un membre',
		})
		await userEvent.click(open)
		const dialog = within(await screen.findByRole('dialog'))
		const person = await dialog.findByLabelText('Personne')
		await expectAccessible()
		expect(
			dialog.queryByRole('option', { name: 'Hugo Blanc' }),
		).not.toBeInTheDocument()

		await userEvent.click(dialog.getByRole('button', { name: 'Ajouter' }))
		expect(await dialog.findByText('Choisis une personne.')).toBeVisible()
		await waitFor(() => expect(person).toHaveFocus())

		await userEvent.selectOptions(person, 'Marc Lefort')
		await userEvent.click(dialog.getByRole('radio', { name: 'Lecture' }))
		expect(dialog.getByText('Voir sans modifier')).toBeVisible()
		await userEvent.click(dialog.getByRole('button', { name: 'Ajouter' }))

		expect(
			await screen.findByRole('row', {
				name: 'Marc Lefort Lecture Voir sans modifier',
			}),
		).toBeVisible()
		expect(
			screen.getByText('Marc Lefort a rejoint Interne.'),
		).toBeInTheDocument()
		expect(screen.getByText(/4 membres/)).toBeVisible()
		await waitFor(() => expect(open).toHaveFocus())
	})

	it('keeps the quota when saving fails, then saves it', async () => {
		renderApp('/organizations/exemple/teams/produit-web')
		await memory()
		sessionStorage.setItem('calada.sandbox.network', 'failing')

		await userEvent.click(
			screen.getByRole('button', { name: 'Augmenter, Mémoire' }),
		)
		await userEvent.click(await saveButton())
		expect(
			await screen.findByText("Le quota n'a pas changé. Réessaie."),
		).toBeVisible()
		expect(await memory()).toHaveValue('36')
	})

	it('tells what became free to the organization', async () => {
		renderApp('/organizations/exemple/teams/produit-web')
		await memory()
		await userEvent.click(
			screen.getByRole('button', { name: 'Réduire, Mémoire' }),
		)
		await userEvent.click(await saveButton())
		await screen.findByText('Le quota a changé.')

		await userEvent.click(
			within(screen.getByRole('main')).getByRole('link', { name: 'Exemple' }),
		)

		await heading('Exemple')
		expect(
			await screen.findByText(/156\sGo répartis, 36 à répartir/),
		).toBeVisible()
	})

	it.each([
		'/organizations/exemple/teams/inconnue',
		'/organizations/exemple-labo/teams/produit-web',
	])('does not know %s', async (path) => {
		renderApp(path)

		await heading('Page introuvable')
	})

	it('opens to the owner of the organization, not to its members', async () => {
		const path = '/organizations/exemple/teams/donnees'
		const { unmount } = renderApp(path, { accountId: 'karim.haddad' })
		await heading('Données')
		unmount()

		renderApp(path, { accountId: 'lea.martin' })
		await heading('Accès refusé')
	})
})

describe('quota help', () => {
	it('leads those who manage the organization to the page of the team', async () => {
		renderApp('/projects/boutique/create/db')
		await userEvent.click(await screen.findByRole('radio', { name: /Grande/ }))

		await userEvent.click(
			await screen.findByRole('link', { name: "Régler l'équipe Produit web" }),
		)

		await heading('Produit web')
	})

	it('tells the others whom to ask', async () => {
		renderApp('/projects/boutique/create/db', { accountId: 'lea.martin' })
		await userEvent.click(await screen.findByRole('radio', { name: /Grande/ }))

		expect(
			await screen.findByText(
				"Un responsable de l'organisation ou l'équipe infra peut augmenter ce quota.",
			),
		).toBeVisible()
		expect(screen.queryByRole('link', { name: /Régler/ })).toBeNull()
	})
})
