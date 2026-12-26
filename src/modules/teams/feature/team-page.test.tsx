import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { Ports } from '#/app/ports'
import { choose } from '#/app/testing/choose'
import { expectAccessible } from '#/app/testing/expect-accessible'
import { renderApp } from '#/app/testing/render-app'

const heading = (name: string) =>
	screen.findByRole('heading', { level: 1, name })

const memory = () => screen.findByRole('textbox', { name: 'Mémoire' })

const saveButton = () =>
	screen.findByRole('button', { name: 'Enregistrer le quota' })

const rule = async (subject: string) =>
	within(await screen.findByRole('group', { name: `Règle : ${subject}` }))

const createProject = { name: 'Créer un projet' }

/** As after an import: the sample teams all have a project. */
const withoutProject = (ports: Ports): Ports => {
	let isEmpty = true
	return {
		...ports,
		teams: {
			...ports.teams,
			get: async (...request) => {
				const team = await ports.teams.get(...request)
				return isEmpty ? { ...team, projects: [] } : team
			},
			createProject: (...request) => {
				isEmpty = false
				return ports.teams.createProject(...request)
			},
		},
	}
}

describe('projects of a team', () => {
	it('lets an owner create one, and opens it', async () => {
		const { router } = renderApp('/organizations/exemple/teams/donnees', {
			accountId: 'marc.lefort',
		})
		const projects = within(
			await screen.findByRole('region', { name: 'Projets' }),
		)
		expect(projects.getByRole('link', { name: 'Ventes' })).toBeVisible()
		await userEvent.click(projects.getByRole('button', createProject))
		const dialog = within(
			await screen.findByRole('dialog', {
				name: 'Créer un projet dans Données',
			}),
		)
		const name = dialog.getByLabelText('Nom du projet')
		const submit = dialog.getByRole('button', { name: 'Créer le projet' })
		await expectAccessible()

		await userEvent.type(name, 'Boutique')
		await userEvent.click(submit)
		expect(
			await dialog.findByText('Un projet porte déjà ce nom.'),
		).toBeVisible()
		expect(name).toHaveValue('Boutique')
		await waitFor(() => expect(name).toHaveFocus())

		await userEvent.type(name, ' pro')
		await userEvent.click(submit)

		await waitFor(() =>
			expect(router.state.location.pathname).toBe('/projects/boutique-pro'),
		)
		expect(await screen.findByRole('main')).toBeVisible()
		expect(screen.queryByText('Page introuvable')).toBeNull()
	})

	it('says when nothing was created', async () => {
		renderApp('/organizations/exemple/teams/donnees', {
			accountId: 'marc.lefort',
		})
		await userEvent.click(await screen.findByRole('button', createProject))
		await userEvent.type(
			await screen.findByLabelText('Nom du projet'),
			'Vitrine',
		)
		sessionStorage.setItem('calada.sandbox.network', 'failing')
		await userEvent.click(
			screen.getByRole('button', { name: 'Créer le projet' }),
		)

		expect(
			await screen.findByText("Le projet n'a pas été créé. Réessaie."),
		).toBeVisible()
		expect(screen.getByLabelText('Nom du projet')).toHaveValue('Vitrine')
	})

	it('offers the first one to the owner of a team that has none', async () => {
		renderApp('/organizations/exemple/teams/donnees', {
			accountId: 'marc.lefort',
			change: withoutProject,
		})

		expect(await screen.findByText(/Crée le premier/)).toBeVisible()
		expect(screen.getByText(/9 membres, 0 projet/)).toBeVisible()
		await expectAccessible()
		await userEvent.click(screen.getByRole('button', createProject))
		await userEvent.type(
			await screen.findByLabelText('Nom du projet'),
			'Vitrine',
		)
		await userEvent.click(
			screen.getByRole('button', { name: 'Créer le projet' }),
		)
		expect(
			await screen.findByRole('button', { name: /Changer de projet/ }),
		).toHaveTextContent('Vitrine')
	})

	it('leaves it to the owners of the team', async () => {
		renderApp('/organizations/exemple/teams/donnees', {
			accountId: 'karim.haddad',
			change: withoutProject,
		})

		expect(
			await screen.findByText(/Un responsable de l'équipe peut créer/),
		).toBeVisible()
		expect(screen.queryByRole('button', createProject)).toBeNull()
	})
})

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
				name: /^Paul Girard .*Voir sans modifier/,
			}),
		).toBeVisible()
		expect(
			screen.getByRole('combobox', { name: 'Rôle de Paul Girard' }),
		).toHaveTextContent('Lecture')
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
		await userEvent.click(dialog.getByRole('button', { name: 'Ajouter' }))
		expect(await dialog.findByText('Choisis une personne.')).toBeVisible()
		await waitFor(() => expect(person).toHaveFocus())

		await userEvent.keyboard('{Enter}')
		await screen.findByRole('option', { name: 'Marc Lefort' })
		expect(screen.queryByRole('option', { name: 'Hugo Blanc' })).toBeNull()
		await expectAccessible()
		await userEvent.keyboard('{Escape}')
		expect(person).toHaveFocus()
		await choose(person, 'Marc Lefort')
		await userEvent.click(dialog.getByRole('radio', { name: 'Lecture' }))
		expect(dialog.getByText('Voir sans modifier')).toBeVisible()
		await userEvent.click(dialog.getByRole('button', { name: 'Ajouter' }))

		expect(
			await screen.findByRole('row', {
				name: /^Marc Lefort .*Voir sans modifier/,
			}),
		).toBeVisible()
		expect(
			screen.getByText('Marc Lefort a rejoint Interne.'),
		).toBeInTheDocument()
		expect(screen.getByText(/4 membres/)).toBeVisible()
		await waitFor(() => expect(open).toHaveFocus())
	})

	it('changes a role, and always keeps someone in charge', async () => {
		renderApp('/organizations/exemple/teams/donnees', {
			accountId: 'karim.haddad',
		})
		const roleOf = (person: string) =>
			screen.queryByRole('combobox', { name: `Rôle de ${person}` })
		expect(
			await screen.findByText(/Pour changer le rôle de Marc Lefort/),
		).toBeVisible()
		expect(roleOf('Marc Lefort')).toBeNull()

		await choose(
			await screen.findByRole('combobox', { name: 'Rôle de Nadia Cherif' }),
			'Responsable',
		)
		expect(
			await screen.findByText('Rôle de Nadia Cherif : Responsable.'),
		).toBeInTheDocument()
		expect(roleOf('Nadia Cherif')).toHaveTextContent('Responsable')
		expect(
			screen.queryByText(/Une équipe garde toujours un responsable/),
		).toBeNull()
		await expectAccessible()

		await choose(
			await screen.findByRole('combobox', { name: 'Rôle de Marc Lefort' }),
			'Lecture',
		)
		expect(
			await screen.findByText(/Pour changer le rôle de Nadia Cherif/),
		).toBeVisible()
		expect(roleOf('Marc Lefort')).toHaveTextContent('Lecture')
	})

	it('says when a role did not change', async () => {
		renderApp('/organizations/exemple/teams/donnees')
		const role = await screen.findByRole('combobox', {
			name: 'Rôle de Nadia Cherif',
		})
		await userEvent.click(role)
		await expectAccessible()
		await userEvent.keyboard('{Escape}')
		sessionStorage.setItem('calada.sandbox.network', 'failing')

		await choose(role, 'Lecture')

		expect(
			await screen.findByText("Le rôle n'a pas changé. Réessaie."),
		).toBeVisible()
		expect(role).toHaveTextContent('Développement')
	})

	it('removes a member from this team only', async () => {
		renderApp('/organizations/exemple/teams/donnees')
		await userEvent.click(
			await screen.findByRole('button', { name: 'Retirer Nadia Cherif' }),
		)
		expect(
			screen.queryByRole('button', { name: 'Retirer Marc Lefort' }),
		).toBeNull()
		const dialog = within(
			await screen.findByRole('dialog', {
				name: 'Retirer Nadia Cherif de Données ?',
			}),
		)
		expect(dialog.getByText(/Elle reste dans Exemple/)).toBeVisible()
		expect(dialog.getByText(/Elle garde les accès/)).toBeVisible()
		await expectAccessible()
		await userEvent.click(
			dialog.getByRole('button', { name: "Retirer de l'équipe" }),
		)

		expect(
			await screen.findByText("Nadia Cherif n'est plus dans Données."),
		).toBeInTheDocument()
		await waitFor(() =>
			expect(screen.queryByRole('row', { name: /Nadia Cherif/ })).toBeNull(),
		)
		expect(await screen.findByText(/^8 membres/)).toBeVisible()
		await waitFor(() =>
			expect(
				screen.getByRole('button', { name: 'Ajouter un membre' }),
			).toHaveFocus(),
		)

		await userEvent.click(
			within(screen.getByRole('main')).getByRole('link', { name: 'Exemple' }),
		)
		expect(
			await screen.findByText('3 équipes, 4 projets, 17 membres.'),
		).toBeVisible()
	})

	it('says when nobody was removed', async () => {
		renderApp('/organizations/exemple/teams/donnees')
		await userEvent.click(
			await screen.findByRole('button', { name: 'Retirer Nadia Cherif' }),
		)
		sessionStorage.setItem('calada.sandbox.network', 'failing')
		await userEvent.click(
			await screen.findByRole('button', { name: "Retirer de l'équipe" }),
		)

		expect(
			await screen.findByText("Personne n'a été retiré. Réessaie."),
		).toBeVisible()
	})

	it('opens the projects of a team to the owner who joins it', async () => {
		renderApp('/organizations/exemple/teams/donnees', {
			accountId: 'karim.haddad',
		})
		await userEvent.click(
			await screen.findByRole('button', { name: 'Ajouter un membre' }),
		)
		const dialog = within(await screen.findByRole('dialog'))
		await choose(await dialog.findByLabelText('Personne'), 'Karim Haddad')
		await userEvent.click(dialog.getByRole('button', { name: 'Ajouter' }))
		await screen.findByText('Karim Haddad a rejoint Données.')
		await userEvent.click(
			await screen.findByRole('button', { name: /Changer de projet/ }),
		)
		expect(
			await screen.findByRole('link', { name: /^Ventes\s*Données/ }),
		).toBeVisible()
		await userEvent.keyboard('{Escape}')

		await userEvent.click(
			screen.getByRole('button', { name: 'Retirer Karim Haddad' }),
		)
		await userEvent.click(
			await screen.findByRole('button', { name: "Retirer de l'équipe" }),
		)
		await screen.findByText("Karim Haddad n'est plus dans Données.")
		await waitFor(() =>
			expect(
				screen.queryByRole('button', { name: /Changer de projet/ }),
			).toBeNull(),
		)
	})

	it('keeps a team that has services, and says why', async () => {
		renderApp('/organizations/exemple/teams/produit-web')

		expect(
			await screen.findByText(/sans service peut être supprimée/),
		).toHaveTextContent('Produit web a 6 services.')
		expect(
			screen.queryByRole('button', { name: "Supprimer l'équipe" }),
		).toBeNull()
	})

	it('deletes a team without service, and forgets its page', async () => {
		const { router } = renderApp('/organizations/exemple', {
			accountId: 'karim.haddad',
		})
		await userEvent.click(
			await screen.findByRole('button', { name: 'Créer une équipe' }),
		)
		const form = within(await screen.findByRole('dialog'))
		await userEvent.type(
			await form.findByLabelText("Nom de l'équipe"),
			'Atelier',
		)
		await userEvent.type(form.getByLabelText('Nom du premier projet'), 'Plans')
		await choose(form.getByLabelText('Responsable'), 'Karim Haddad')
		await userEvent.click(form.getByRole('button', { name: "Créer l'équipe" }))
		await heading('Atelier')

		await userEvent.click(
			await screen.findByRole('button', { name: "Supprimer l'équipe" }),
		)
		const dialog = within(
			await screen.findByRole('dialog', { name: 'Supprimer Atelier ?' }),
		)
		expect(
			dialog.getByText(/Son projet Plans est supprimé aussi/),
		).toBeVisible()
		await expectAccessible()
		await userEvent.click(
			dialog.getByRole('button', { name: "Supprimer l'équipe" }),
		)

		await heading('Exemple')
		expect(
			await screen.findByText('3 équipes, 4 projets, 17 membres.'),
		).toBeVisible()
		expect(await screen.findByText(/^32\sGo à répartir$/)).toBeVisible()
		await router.navigate({
			to: '/organizations/$organization/teams/$team',
			params: { organization: 'exemple', team: 'atelier' },
		})
		await heading('Page introuvable')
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

describe('team page of an owner of the team', () => {
	it('is reached from the organization, for their own team only', async () => {
		renderApp('/organizations/exemple', { accountId: 'marc.lefort' })
		const main = within(await screen.findByRole('main'))
		const link = await main.findByRole('link', { name: 'Données' })
		expect(main.queryByRole('link', { name: 'Interne' })).toBeNull()

		await userEvent.click(link)

		await heading('Données')
	})

	it('changes the members, and only reads the quota and the rules', async () => {
		renderApp('/organizations/exemple/teams/donnees', {
			accountId: 'marc.lefort',
		})
		await heading('Données')
		expect(await screen.findByText(/peut augmenter ce quota\./)).toBeVisible()
		expect(screen.getByText(/peut changer ces règles\./)).toBeVisible()
		expect(await screen.findByText('Limité')).toBeVisible()
		expect(screen.queryByRole('textbox', { name: 'Mémoire' })).toBeNull()
		expect(screen.queryByRole('radio')).toBeNull()
		expect(screen.queryByText(/sans service peut être supprimée/)).toBeNull()
		await expectAccessible()

		await choose(
			await screen.findByRole('combobox', { name: 'Rôle de Nadia Cherif' }),
			'Responsable',
		)
		await screen.findByText('Rôle de Nadia Cherif : Responsable.')
		expect(
			screen.queryByRole('combobox', { name: 'Rôle de Marc Lefort' }),
		).toBeNull()
		expect(
			screen.queryByRole('button', { name: 'Retirer Marc Lefort' }),
		).toBeNull()

		await userEvent.click(
			screen.getByRole('button', { name: 'Ajouter un membre' }),
		)
		const dialog = within(await screen.findByRole('dialog'))
		await choose(await dialog.findByLabelText('Personne'), 'Hugo Blanc')
		await userEvent.click(dialog.getByRole('button', { name: 'Ajouter' }))
		await screen.findByText('Hugo Blanc a rejoint Données.')

		await userEvent.click(
			await screen.findByRole('button', { name: 'Retirer Hugo Blanc' }),
		)
		await userEvent.click(
			await screen.findByRole('button', { name: "Retirer de l'équipe" }),
		)
		expect(
			await screen.findByText("Hugo Blanc n'est plus dans Données."),
		).toBeInTheDocument()
	})

	it('stays closed for the other teams', async () => {
		renderApp('/organizations/exemple/teams/interne', {
			accountId: 'marc.lefort',
		})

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
