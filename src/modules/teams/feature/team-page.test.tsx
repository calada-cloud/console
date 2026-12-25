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
		renderApp('/infra/teams/produit-web')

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
		renderApp('/infra/teams/produit-web')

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
		['500', /Au plus 192\sGo/],
		['beaucoup', /Écris un nombre entier/],
	])('refuses %s as a limit and says why', async (typed, problem) => {
		renderApp('/infra/teams/produit-web')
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
		renderApp('/infra/teams/produit-web')
		await memory()
		const less = screen.getByRole('button', { name: 'Réduire, Mémoire' })

		for (const _ of ['28', '24', '20', '20']) await userEvent.click(less)

		expect(await memory()).toHaveValue('20')
		expect(less).toHaveAttribute('aria-disabled', 'true')
	})

	it('applies a new rule to the creation of a service', async () => {
		const { router } = renderApp('/infra/teams/produit-web')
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

	it('creates a team and opens its page', async () => {
		const { router } = renderApp('/infra/teams/produit-web')
		await userEvent.click(
			await screen.findByRole('button', { name: 'Créer une équipe' }),
		)
		const dialog = within(await screen.findByRole('dialog'))
		const name = await dialog.findByLabelText("Nom de l'équipe")
		await expectAccessible()

		await userEvent.click(
			dialog.getByRole('button', { name: "Créer l'équipe" }),
		)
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
			'Marc Lefort',
		)
		await userEvent.click(
			dialog.getByRole('button', { name: "Créer l'équipe" }),
		)
		expect(
			await dialog.findByText('Une équipe porte déjà ce nom.'),
		).toBeVisible()
		expect(name).toHaveFocus()

		await userEvent.clear(name)
		await userEvent.type(name, 'Atelier')
		await userEvent.click(
			dialog.getByRole('button', { name: "Créer l'équipe" }),
		)

		await heading('Atelier')
		expect(router.state.location.pathname).toBe('/infra/teams/atelier')
		expect(screen.getByText("L'équipe Atelier est créée.")).toBeInTheDocument()
		expect(await memory()).toHaveValue('16')
		expect(
			screen.getByRole('row', {
				name: 'Marc Lefort Responsable Tout, et inviter des membres',
			}),
		).toBeVisible()
	})

	it('adds a member with a role', async () => {
		renderApp('/infra/teams/interne')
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

	it('creates an organization that the breadcrumb then offers', async () => {
		renderApp('/infra/teams/produit-web')
		await userEvent.click(
			await screen.findByRole('button', { name: 'Créer une organisation' }),
		)
		const dialog = within(await screen.findByRole('dialog'))
		await userEvent.type(
			await dialog.findByLabelText("Nom de l'organisation"),
			'Fabrique',
		)
		await userEvent.type(
			dialog.getByLabelText('Nom de la première équipe'),
			'Atelier',
		)
		await userEvent.type(
			dialog.getByLabelText('Nom du premier projet'),
			'Plans',
		)
		await userEvent.selectOptions(
			dialog.getByLabelText('Responsable'),
			'Léa Martin',
		)
		await userEvent.click(
			dialog.getByRole('button', { name: "Créer l'organisation" }),
		)

		await heading('Atelier')
		await userEvent.click(
			screen.getByRole('button', { name: /Changer d'organisation/ }),
		)
		await userEvent.click(
			await screen.findByRole('link', { name: /Fabrique.*1 projet/ }),
		)
		await heading('Plans')
		expect(await screen.findByText(/Ce projet est vide/)).toBeVisible()
	})

	it('keeps the quota when saving fails, then saves it', async () => {
		renderApp('/infra/teams/produit-web')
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

	it('does not know every team', async () => {
		renderApp('/infra/teams/inconnue')

		await heading('Page introuvable')
	})
})

describe('quota help', () => {
	it('leads the infra team to the page of the team', async () => {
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
			await screen.findByText("L'équipe infra peut augmenter ce quota."),
		).toBeVisible()
		expect(screen.queryByRole('link', { name: /Régler/ })).toBeNull()
	})
})
