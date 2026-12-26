import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { choose } from '#/app/testing/choose'
import { expectAccessible } from '#/app/testing/expect-accessible'
import { renderApp } from '#/app/testing/render-app'

const page = '/projects/boutique/services/boutique-db'

const region = (name: RegExp) => screen.findByRole('region', { name })
const title = (name: string) =>
	screen.findByRole('heading', { level: 1, name }, { timeout: 3000 })
const textOf = (element: HTMLElement) =>
	element.textContent?.replace(/\s/g, ' ')

async function openDialog(name: string) {
	await userEvent.click(await screen.findByRole('button', { name }))
	return within(await screen.findByRole('dialog'))
}

const confirmed = 'La plateforme confirme ces accès.'
const inactive = "Ces accès n'ont pas d'effet pour l'instant."
const unconfirmed = "La plateforme n'a pas encore confirmé ces accès."

afterEach(() => {
	vi.useRealTimers()
})

describe('service page', () => {
	it('shows the usage, the access and the backups of a database', async () => {
		renderApp(page)

		await title('boutique-db')
		expect(
			screen.getByText('Base PostgreSQL 18, créée par Léa Martin.'),
		).toBeVisible()
		expect(
			within(await region(/^Utilisation/))
				.getAllByRole('listitem')
				.map(textOf),
		).toEqual([
			'Mémoire 5,1 Go sur 8 Go réservés',
			'Processeur 0,9 cœur sur 4 cœurs réservés',
			'Disque 18 Go sur 40 Go réservés',
		])
		const access = within(await region(/^Accès/))
		expect(access.getAllByRole('row').slice(1).map(textOf)).toEqual([
			"boutique-api · applicationLire et écrireÀ l'instantRetirer",
			'envoi-mails · applicationLireIl y a 4 minRetirer',
			'Léa Martin · membreLire et écrireHier, 16:20Retirer',
		])
		const nights = within(await region(/^Restaurer/)).getAllByRole('radio')
		expect(nights).toHaveLength(14)
		expect(nights.at(-1)).toBeChecked()
		await expectAccessible()
	})

	it('keeps the entry of the service type open in the menu', async () => {
		renderApp(page)
		await title('boutique-db')

		const menu = within(
			screen.getByRole('navigation', { name: 'Navigation principale' }),
		)
		await waitFor(() =>
			expect(
				menu.getByRole('link', { name: /Bases de données/ }),
			).toHaveAttribute('aria-current', 'true'),
		)
		expect(menu.getByRole('link', { name: /Stockage/ })).not.toHaveAttribute(
			'aria-current',
		)
	})

	it('copies the command that connects to the database', async () => {
		const user = userEvent.setup()
		renderApp(page, { accountId: 'lea.martin' })

		await user.click(await screen.findByRole('button', { name: 'Copier' }))

		expect(await screen.findByRole('button', { name: 'Copié' })).toBeVisible()
		expect(await navigator.clipboard.readText()).toBe(
			"psql 'host=boutique-db.boutique.db.exemple.fr port=5432 dbname=app user=write sslmode=verify-full sslrootcert=system oauth_issuer=https://identite.exemple.fr/realms/calada oauth_client_id=psql'",
		)
		expect(
			screen.getByText(/Il te faut psql 18 et son paquet libpq-oauth\./),
		).toBeVisible()
	})

	it('confirms a new access and shows its command without a reload', async () => {
		renderApp(page, { accountId: 'karim.haddad' })
		await title('boutique-db')
		expect(screen.getByText(/il te faut un accès à ton nom/)).toBeVisible()
		expect(screen.queryByRole('button', { name: 'Copier' })).toBeNull()
		await expectAccessible()

		const dialog = await openDialog('Donner un accès')
		await choose(
			await dialog.findByRole('combobox', { name: 'À qui' }),
			'Karim Haddad',
		)
		await userEvent.click(dialog.getByRole('radio', { name: 'Administrer' }))
		vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'] })
		fireEvent.click(dialog.getByRole('button', { name: "Donner l'accès" }))

		expect(await screen.findByText(unconfirmed)).toBeVisible()
		expect(screen.queryByText(confirmed)).toBeNull()
		await expectAccessible()
		await waitFor(() => expect(vi.getTimerCount()).toBeGreaterThan(0))
		vi.advanceTimersByTime(5_000)

		expect(await screen.findByText(confirmed)).toBeVisible()
		expect(screen.getByText(/^psql '.* user=app /)).toBeVisible()
		expect(screen.queryByText(/il te faut un accès à ton nom/)).toBeNull()
	})

	it('says that an older database does not open from a workstation', async () => {
		renderApp('/projects/boutique/services/catalogue-db')

		expect(
			await screen.findByText(/depuis ton poste : il faut PostgreSQL 18\./),
		).toBeVisible()
		expect(screen.getByText(inactive)).toBeVisible()
		expect(screen.queryByRole('button', { name: 'Copier' })).toBeNull()
	})

	it('gives an access to a member who has none', async () => {
		renderApp(page)
		const dialog = await openDialog('Donner un accès')
		const beneficiary = await dialog.findByRole('combobox', { name: 'À qui' })
		expect(beneficiary).toHaveTextContent(
			'Choisis une application ou un membre',
		)
		await userEvent.click(beneficiary)
		expect(
			(await screen.findAllByRole('option')).map(
				(option) => option.textContent,
			),
		).toEqual([
			'boutique-web',
			'Karim Haddad',
			'Tom Nguyen',
			'Inès Robert',
			'Paul Girard',
		])
		await userEvent.keyboard('{Escape}')
		await expectAccessible()

		const submit = dialog.getByRole('button', { name: "Donner l'accès" })
		await userEvent.click(submit)
		expect(beneficiary).toHaveAccessibleDescription(
			"Choisis à qui donner l'accès.",
		)

		await choose(beneficiary, 'Inès Robert')
		await userEvent.click(dialog.getByRole('radio', { name: 'Lire et écrire' }))
		await userEvent.click(submit)

		expect(
			await screen.findByRole('row', {
				name: /Inès Robert · membre Lire et écrire Jamais/,
			}),
		).toBeVisible()
		expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
		expect(
			screen.getByRole('button', { name: 'Donner un accès' }),
		).toHaveFocus()
		expect(
			screen.getByText("La demande d'accès pour Inès Robert est envoyée."),
		).toBeInTheDocument()
	})

	it('revokes an access after a confirmation', async () => {
		renderApp(page)
		const dialog = await openDialog("Retirer l'accès de Léa Martin")
		expect(
			dialog.getByText(/Léa Martin ne pourra plus utiliser boutique-db/),
		).toBeVisible()
		await expectAccessible()

		await userEvent.click(
			dialog.getByRole('button', { name: "Retirer l'accès" }),
		)

		await waitFor(() =>
			expect(screen.queryByRole('row', { name: /Léa Martin/ })).toBeNull(),
		)
		expect(screen.getByRole('row', { name: /boutique-api/ })).toBeVisible()
		expect(
			screen.getByRole('button', { name: 'Donner un accès' }),
		).toHaveFocus()
		expect(screen.getByText("Léa Martin n'a plus d'accès.")).toBeInTheDocument()
	})

	it('changes the size without shrinking the disk', async () => {
		renderApp(page)
		const dialog = await openDialog('Changer de taille')
		expect(
			dialog.getByText(
				/Taille actuelle : 4\s?cœurs, 8\s?Go, 40\s?Go de disque/,
			),
		).toBeVisible()
		const submit = dialog.getByRole('button', { name: 'Changer la taille' })
		expect(submit).toBeDisabled()
		expect(
			textOf(await dialog.findByText(/1\s?cœur, 2\s?Go/).then(labelOf)),
		).toMatch(/40 Go de disque/)

		await userEvent.click(dialog.getByRole('radio', { name: /Moyenne/ }))
		expect(
			await dialog.findByText(/Il te restera 16\s?Go de mémoire/),
		).toBeVisible()
		await expectAccessible()
		await userEvent.click(submit)

		expect(
			await within(await region(/^Utilisation/)).findByText(
				/sur 50\s?Go réservés/,
			),
		).toBeVisible()
		expect(await screen.findByText(/16\s?Go de mémoire libres/)).toBeVisible()
	})

	it('says what blocks a size over the quota', async () => {
		renderApp('/projects/boutique/services/photos-produits')
		const dialog = await openDialog('Changer de taille')

		await userEvent.click(await dialog.findByRole('radio', { name: /Grande/ }))

		expect(await dialog.findByText(/Il manque 60\s?Go de disque/)).toBeVisible()
		expect(
			dialog.getByRole('button', { name: 'Quota insuffisant' }),
		).toBeDisabled()
	})

	it('restores a night in a copy, then opens the copy', async () => {
		renderApp(page)
		const [firstNight] = await within(await region(/^Restaurer/)).findAllByRole(
			'radio',
		)
		if (!firstNight) throw new Error('No night')
		await userEvent.click(firstNight)
		expect(firstNight).toBeChecked()

		const dialog = await openDialog('Restaurer une copie')
		const name = dialog.getByRole('textbox', { name: 'Nom de la copie' })
		expect(name).toHaveValue('boutique-db-copie')
		await expectAccessible()
		const submit = dialog.getByRole('button', { name: 'Restaurer la copie' })

		await userEvent.clear(name)
		await userEvent.type(name, 'catalogue-db')
		await userEvent.click(submit)
		await waitFor(() =>
			expect(name).toHaveAccessibleDescription(/Ce nom est déjà pris/),
		)
		await userEvent.clear(name)
		await userEvent.type(name, 'boutique-db-test')
		await userEvent.click(submit)

		expect(await screen.findByText('boutique-db-test démarre.')).toBeVisible()
		await userEvent.click(screen.getByRole('link', { name: 'Voir la copie' }))

		await title('boutique-db-test')
		expect(screen.getByText('Démarre')).toBeVisible()
		expect(screen.getAllByText('Pas encore mesuré')).toHaveLength(3)
		expect(
			screen.getByText("Personne n'a encore accès à ce service."),
		).toBeVisible()
		for (const state of [confirmed, inactive, unconfirmed])
			expect(screen.queryByText(state)).toBeNull()
		expect(screen.getByText(/Aucune sauvegarde confirmée/)).toBeVisible()
		await expectAccessible()
	})

	it('deletes a service once its name is typed again', async () => {
		const { router } = renderApp(page)
		const dialog = await openDialog('Supprimer la base')
		expect(
			dialog.getByText(
				/récupérable pendant 7 jours, et compte dans le quota jusque-là\. boutique-api, envoi-mails et Léa Martin perdront leur accès\./,
			),
		).toBeVisible()
		const submit = dialog.getByRole('button', { name: 'Supprimer la base' })
		const field = dialog.getByRole('textbox', {
			name: 'Pour confirmer, tape boutique-db',
		})
		await userEvent.type(field, 'boutique')
		expect(submit).toBeDisabled()
		await expectAccessible()

		await userEvent.type(field, '-db')
		await userEvent.click(submit)

		await title('Bases de données')
		expect(router.state.location.href).toBe(
			'/projects/boutique/services?type=db',
		)
		const main = within(screen.getByRole('main'))
		await waitFor(() =>
			expect(
				main.queryByRole('link', { name: /boutique-db/ }),
			).not.toBeInTheDocument(),
		)
		await router.navigate({
			to: '/projects/$project/services/$name',
			params: { project: 'boutique', name: 'boutique-db' },
		})
		expect(await screen.findByText('Page introuvable')).toBeVisible()
	})

	it('says where a deleted database still counts', async () => {
		const { router } = renderApp(page)
		const dialog = await openDialog('Supprimer la base')
		await userEvent.type(dialog.getByRole('textbox'), 'boutique-db')
		await userEvent.click(
			dialog.getByRole('button', { name: 'Supprimer la base' }),
		)
		await title('Bases de données')

		await router.navigate({
			to: '/organizations/$organization/teams/$team',
			params: { organization: 'exemple', team: 'produit-web' },
		})
		expect(
			await screen.findByText(
				/Produit web a 5 services et 1 service supprimé dont les données existent encore\./,
			),
		).toBeVisible()
		expect(screen.getByText(/5 membres, 1 projet, 5 services\./)).toBeVisible()

		await router.navigate({
			to: '/projects/$project/create/$service',
			params: { project: 'boutique', service: 'db' },
		})
		const name = await screen.findByLabelText('Nom')
		await userEvent.clear(name)
		await userEvent.type(name, 'boutique-db')
		await userEvent.click(await screen.findByRole('button', { name: /^Créer/ }))
		expect(
			await screen.findByText(
				'Un service supprimé garde ce nom tant que ses données existent.',
			),
		).toBeVisible()
	})

	it('says when the database is not backed up and the last request refused', async () => {
		renderApp('/projects/ventes/services/ventes-db')

		expect(await screen.findByText('Non sauvegardée.')).toBeVisible()
		expect(
			screen.getByText(/La dernière sauvegarde confirmée date du \d/),
		).toBeVisible()
		expect(
			screen.getByText(/Dernière demande refusée : 16 Go de mémoire/),
		).toBeVisible()
		await expectAccessible()
	})

	it('shows only what an application has', async () => {
		renderApp('/projects/boutique/services/boutique-web')

		await title('boutique-web')
		expect(
			screen.getByRole('link', { name: 'boutique.exemple.fr' }),
		).toHaveAttribute('href', 'https://boutique.exemple.fr')
		expect(
			within(await region(/^Utilisation/)).getAllByRole('listitem'),
		).toHaveLength(2)
		expect(screen.queryByRole('region', { name: /^Accès/ })).toBeNull()
		expect(screen.queryByRole('region', { name: /^Restaurer/ })).toBeNull()
		expect(
			screen.getByText('Une application supprimée ne peut pas être récupérée.'),
		).toBeVisible()
		await expectAccessible()
	})

	it('keeps the dialog open when a change fails, then succeeds', async () => {
		renderApp(page, { network: 'failing' })
		const retry = async () =>
			userEvent.click(await screen.findByRole('button', { name: 'Réessayer' }))
		await retry()
		await screen.findByRole('navigation', { name: 'Navigation principale' })
		await retry()
		await title('boutique-db')
		const dialog = await openDialog('Supprimer la base')
		await userEvent.type(dialog.getByRole('textbox'), 'boutique-db')
		const submit = dialog.getByRole('button', { name: 'Supprimer la base' })

		await userEvent.click(submit)

		expect(await dialog.findByRole('alert')).toHaveTextContent(
			"Le service n'a pas été supprimé. Réessaie.",
		)
		await userEvent.click(submit)
		await title('Bases de données')
	})

	it.each(['inconnu', 'Pas_Un_Nom'])('does not open %s', async (name) => {
		renderApp(`/projects/boutique/services/${name}`)

		expect(await screen.findByText('Page introuvable')).toBeVisible()
	})
})

function labelOf(element: HTMLElement): HTMLElement {
	const label = element.closest('label')
	if (!label) throw new Error('No label')
	return label
}
