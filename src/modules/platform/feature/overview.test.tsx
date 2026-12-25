import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { expectAccessible } from '#/app/testing/expect-accessible'
import { renderApp } from '#/app/testing/render-app'

const card = (name: string) => screen.findByRole('region', { name })

const textsOf = (elements: readonly HTMLElement[]) =>
	elements.map((element) => element.textContent?.replace(/\s/g, ' '))

describe('overview', () => {
	it('shows the capacity, the teams and the machines', async () => {
		renderApp('/infra')

		expect(
			await screen.findByText(
				'2 organisations, 4 équipes, 35 services, 4 machines.',
			),
		).toBeVisible()
		await screen.findByText(/384\sGo au total/)
		expect(await card('Mémoire')).toHaveTextContent(
			/384\sGo au total.*Utilisé144.*Accordé, libre144.*À distribuer96/,
		)
		expect(await card('Disque')).toHaveTextContent(
			/20\s000\sGo au total.*5\s200.*7\s800.*7\s000/,
		)

		const teams = await card('Équipes')
		expect(textsOf(await within(teams).findAllByRole('row')).slice(1)).toEqual([
			'Produit webExemple5620 / 3210 / 16180 / 500',
			'DonnéesExemple91472 / 9628 / 483 200 / 6 000',
			'RechercheExemple Labo6840 / 6414 / 241 400 / 3 000',
			'InterneExemple3712 / 326 / 16420 / 1 000',
			'Total2335144 / 22458 / 1045 200 / 10 500',
		])

		const organizations = await card('Organisations')
		expect(textsOf(within(organizations).getAllByRole('row')).slice(1)).toEqual(
			[
				'Exemple3160 / 19280 / 887 500 / 9 000',
				'Exemple Labo164 / 9624 / 283 000 / 4 000',
			],
		)

		const machines = await card('Machines')
		expect(machines).toHaveTextContent('4 sur 4 en ligne')
		expect(textsOf(within(machines).getAllByRole('row'))[1]).toBe(
			'lame-1En ligne42 / 9618 / 3234 %',
		)
		await expectAccessible()
	})

	it('puts what is broken first and never says that all works', async () => {
		renderApp('/infra')

		const watched = await card('À surveiller')
		expect(textsOf(await within(watched).findAllByRole('listitem'))).toEqual([
			"export-ventes est en panneDonnées. L'image ventes/export:v12 est introuvable.",
			"ventes-db n'est pas sauvegardéeDonnées",
			'Données a utilisé 75 % de sa mémoire72 Go sur 96',
			'catalogue-db remplit son disqueProduit web, 86 % utilisés',
			'2 actions refusées en 24 heures1 accès, 1 limite dépassée',
		])
		expect(screen.getByText('1 service en panne')).toBeVisible()
		expect(screen.queryByText('Tout fonctionne')).toBeNull()

		await userEvent.click(
			within(watched).getByRole('link', { name: /catalogue-db/ }),
		)
		expect(
			await screen.findByRole('heading', { level: 1, name: 'catalogue-db' }),
		).toBeVisible()
	})

	it('shows the memory trend, the services and the last entries', async () => {
		renderApp('/infra')

		await screen.findByText(
			'2 organisations, 4 équipes, 35 services, 4 machines.',
		)
		expect(await card('Mémoire utilisée')).toHaveTextContent(
			/\+40\sGo en 14 jours.*104\sGo.*Aujourd'hui, 144\sGo/,
		)
		expect(await card('Services')).toHaveTextContent(
			/35 en tout.*11 Bases.*7 Stockages.*17 Apps/,
		)
		const activity = await card('Activité')
		expect(textsOf(await within(activity).findAllByRole('listitem'))).toEqual([
			'Marc Lefort a créé la base previsions-dbIl y a 2 min',
			'Léa Martin a mis en ligne une nouvelle version de boutique-webIl y a 12 min',
			expect.stringMatching(
				/^export-ventes s'est vu refuser l'écriture dans boutique-db/,
			),
			expect.stringMatching(
				/^Tom Nguyen a dépassé la limite de 16 Go par base/,
			),
		])
	})

	it('opens the journal on what was refused', async () => {
		const { router } = renderApp('/infra')

		await userEvent.click(
			await within(await card('À surveiller')).findByRole('link', {
				name: /actions refusées/,
			}),
		)

		expect(
			await screen.findByRole('heading', { level: 1, name: 'Journal' }),
		).toBeVisible()
		expect(router.state.location.search).toEqual({ query: 'gravite:attention' })
	})

	it('opens the page of a team', async () => {
		renderApp('/infra')

		await userEvent.click(
			await within(await card('Équipes')).findByRole('link', {
				name: 'Recherche',
			}),
		)

		expect(
			await screen.findByRole('heading', { level: 1, name: 'Recherche' }),
		).toBeVisible()
	})

	it('opens the page of an organization', async () => {
		renderApp('/infra')

		await userEvent.click(
			await within(await card('Organisations')).findByRole('link', {
				name: 'Exemple Labo',
			}),
		)

		expect(
			await screen.findByRole('heading', { level: 1, name: 'Exemple Labo' }),
		).toBeVisible()
	})

	it('keeps the other cards when one fails, and retries it', async () => {
		renderApp('/infra', { network: 'failing' })
		await userEvent.click(
			await screen.findByRole('button', { name: 'Réessayer' }),
		)

		const machines = await card('Machines')
		await within(machines).findByText(
			"L'état de la plateforme n'est pas arrivé.",
		)
		await within(await card('Équipes')).findByText(
			'Les équipes ne sont pas arrivées.',
		)
		await expectAccessible()
		await userEvent.click(
			within(machines).getByRole('button', { name: 'Réessayer' }),
		)

		expect(await within(machines).findByText('lame-1')).toBeVisible()
		expect(screen.getByText('Les équipes ne sont pas arrivées.')).toBeVisible()
	})

	it('shows a skeleton in each card while it loads', async () => {
		renderApp('/infra', { network: 'slow' })

		expect(
			await screen.findByText('Chargement des équipes'),
		).toBeInTheDocument()
		await expectAccessible()
		expect(
			await screen.findByText(
				'2 organisations, 4 équipes, 35 services, 4 machines.',
			),
		).toBeVisible()
	})
})
