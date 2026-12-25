import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { expectAccessible } from '#/app/testing/expect-accessible'
import { renderApp } from '#/app/testing/render-app'

const quotaEffect = () =>
	screen.findByRole('region', { name: 'Effet sur le quota' })
const nameField = () => screen.findByRole('textbox', { name: 'Nom' })
const submit = () => screen.findByRole('button', { name: 'Créer le service' })
const itemsOf = (element: HTMLElement) =>
	within(element)
		.getAllByRole('listitem')
		.map((item) => item.textContent?.replace(/\s/g, ' '))

describe('service configuration', () => {
	it('creates a database, then shows it starting on the project home', async () => {
		renderApp('/projects/boutique/create/db')

		expect(await nameField()).toHaveValue('commandes-db')
		expect(screen.getByRole('radio', { name: /Moyenne/ })).toBeChecked()
		expect(screen.getByRole('radio', { name: 'PostgreSQL 18' })).toBeChecked()
		expect(
			screen.getByRole('switch', { name: 'Sauvegarde chaque nuit' }),
		).toHaveAccessibleDescription(/^À 0[45]:00 UTC\+[12], gardée 14 jours$/)
		const effect = await quotaEffect()
		await within(effect).findByText(/Il te restera 8\s?Go de mémoire/)
		expect(itemsOf(effect)).toEqual([
			'Mémoire24 Go sur 32',
			'Processeur12 cœurs sur 16',
			'Disque230 Go sur 500',
		])
		await expectAccessible()

		await userEvent.click(await submit())

		await within(effect).findByText('commandes-db démarre.')
		const home = within(effect).getByRole('link', { name: 'Voir le projet' })
		expect(home).toHaveFocus()
		await within(effect).findByText(/Il te reste 8\s?Go de mémoire/)
		await screen.findByText(/8\s?Go de mémoire libres/)
		expect(itemsOf(effect)[0]).toBe('Mémoire24 Go sur 32')
		await expectAccessible()

		await userEvent.click(home)

		const services = await screen.findByRole('region', { name: /^Services/ })
		expect(
			await within(services).findByRole('link', { name: /commandes-db/ }),
		).toHaveTextContent(/Démarre.*Sauvegarde non confirmée/)
		expect(
			await screen.findByText(/Samira Benali a créé la base commandes-db/),
		).toBeVisible()
	})

	it('says what blocks when the quota is too small', async () => {
		renderApp('/projects/boutique/create/db')
		const effect = await quotaEffect()
		await within(effect).findByText(/Il te restera/)

		await userEvent.click(screen.getByRole('radio', { name: /Grande/ }))

		await within(effect).findByText(/Il manque 4\s?Go de mémoire/)
		expect(
			within(effect).getByText(
				/boutique-db 8\s?Go, boutique-api 4\s?Go, catalogue-db 4\s?Go/,
			),
		).toBeVisible()
		expect(
			screen.getByRole('button', { name: 'Quota insuffisant' }),
		).toBeDisabled()
		await expectAccessible()
	})

	it('builds the form of an application from its catalog fields', async () => {
		renderApp('/projects/boutique/create/app')
		await userEvent.click(await submit())

		const image = screen.getByRole('textbox', { name: 'Image' })
		await waitFor(() => expect(image).toHaveFocus())
		expect(image).toHaveAccessibleDescription(
			/Exemple : boutique\/back-office:latest Remplis le champ « Image »\./,
		)
		await expectAccessible()

		await userEvent.type(image, 'boutique/back-office:v1')
		expect(image).toBeValid()
		await userEvent.click(
			screen.getByRole('radio', { name: 'Privé au projet' }),
		)
		await userEvent.click(await submit())
		await userEvent.click(
			await screen.findByRole('link', { name: 'Voir le projet' }),
		)

		const services = await screen.findByRole('region', { name: /^Services/ })
		expect(
			await within(services).findByRole('link', { name: /back-office/ }),
		).toHaveTextContent(/Démarre.*Privée au projet/)
	})

	it('counts only the disk for a storage', async () => {
		renderApp('/projects/boutique/create/storage')

		const effect = await quotaEffect()
		expect(
			await within(effect).findByText(/Il te restera 120\s?Go de disque/),
		).toBeVisible()
		await userEvent.click(screen.getByRole('radio', { name: /Grande/ }))
		expect(
			await within(effect).findByText(/Il manque 180\s?Go de disque/),
		).toBeVisible()
	})

	it.each([
		['', 'Donne un nom au service.'],
		['Commandes DB', /Utilise des minuscules sans accent/],
		['boutique-db', 'Ce nom est déjà pris dans ce projet.'],
	])('refuses the name "%s"', async (name, problem) => {
		renderApp('/projects/boutique/create/db')
		const field = await nameField()
		await userEvent.clear(field)
		if (name) await userEvent.type(field, name)

		await userEvent.click(await submit())

		expect(await screen.findByText(problem)).toBeVisible()
		await waitFor(() => expect(field).toHaveFocus())
		expect(field).toBeInvalid()
		await expectAccessible()

		await userEvent.clear(field)
		await userEvent.type(field, 'commandes-db')
		await waitFor(() => expect(field).toBeValid())
	})

	it('keeps the form when the creation fails, then creates the service', async () => {
		renderApp('/projects/boutique/create/db', { network: 'failing' })
		await userEvent.click(
			await screen.findByRole('button', { name: 'Réessayer' }),
		)
		await screen.findByRole('navigation', { name: 'Navigation principale' })
		await userEvent.click(
			await screen.findByRole('button', { name: 'Réessayer' }),
		)
		const field = await nameField()
		await userEvent.clear(field)
		await userEvent.type(field, 'paiements-db')

		await userEvent.click(await submit())

		expect(
			await screen.findByText("Le service n'a pas été créé. Réessaie."),
		).toBeVisible()
		expect(field).toHaveValue('paiements-db')
		await userEvent.click(await submit())
		expect(await screen.findByText('paiements-db démarre.')).toBeVisible()
	})

	it.each(['cache', 'model', 'mysql'])('does not open %s', async (service) => {
		renderApp(`/projects/boutique/create/${service}`)

		expect(await screen.findByText('Page introuvable')).toBeVisible()
	})
})
