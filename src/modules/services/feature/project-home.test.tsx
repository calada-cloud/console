import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { expectAccessible } from '#/app/testing/expect-accessible'
import { renderApp } from '#/app/testing/render-app'

const section = (name: RegExp) => screen.findByRole('region', { name })

const card = async (name: RegExp) =>
	within(await section(/^Services/)).findByRole('link', { name })

describe('project home', () => {
	it('shows the services, the quota and the last changes', async () => {
		renderApp('/projects/boutique')

		expect(await card(/boutique-db/)).toHaveTextContent(
			/En ligne.*Base de données.*8 Go de mémoire.*Sauvegardée .*UTC/,
		)
		expect(await card(/catalogue-db/)).toHaveTextContent('Disque à 86 %')
		expect(await card(/photos-produits/)).toHaveTextContent(
			/120 Go.*48 210 fichiers/,
		)
		expect(await card(/boutique-web/)).toHaveTextContent('boutique.exemple.fr')
		expect(await card(/boutique-api/)).toHaveTextContent('Privée au projet')
		expect(screen.getByText('6 services, 1 à surveiller.')).toBeVisible()

		const quota = await section(/^Quota/)
		expect(
			(await within(quota).findAllByRole('listitem')).map((item) =>
				item.textContent?.replace(/\s/g, ' '),
			),
		).toEqual([
			'Mémoire12 Go restants20 Go utilisés sur 32',
			'Processeur6 cœurs restants10 cœurs utilisés sur 16',
			'Disque320 Go restants180 Go utilisés sur 500',
		])

		const activity = await section(/^Activité/)
		expect(
			(await within(activity).findAllByRole('listitem')).map(
				(item) => item.textContent,
			),
		).toEqual([
			'Léa Martin a mis en ligne une nouvelle version de boutique-webIl y a 12 min',
			"boutique-api a obtenu l'accès en écriture à boutique-dbHier, 17:42",
			expect.stringMatching(
				/^Karim Haddad a créé le stockage photos-produits\p{Lu}\p{Ll}+, 10:05$/u,
			),
		])
		await expectAccessible()
	})

	it('says what is wrong without hiding that a service still runs', async () => {
		renderApp('/projects/ventes')

		const refused = await card(/ventes-db/)
		expect(refused).toHaveTextContent('En ligne')
		expect(refused).toHaveTextContent(
			'Dernière demande refusée : 16 Go de mémoire au maximum par base.',
		)
		expect(refused).toHaveTextContent('Non sauvegardée')
		expect(await card(/previsions-db/)).toHaveTextContent(
			/Démarre.*Sauvegarde non confirmée/,
		)
		expect(await card(/export-ventes/)).toHaveTextContent(
			/En panne.*L'image ventes\/export:v12 est introuvable\./,
		)
		expect(screen.getByText('4 services, 2 à surveiller.')).toBeVisible()
		await expectAccessible()
	})

	it('says what to do in an empty project', async () => {
		renderApp('/projects/prototype')

		expect(await screen.findByText(/Ce projet est vide/)).toBeVisible()
		expect(screen.getByText('Aucun service.')).toBeVisible()
		expect(await screen.findByText(/Rien pour l'instant/)).toBeVisible()
		await expectAccessible()
	})

	it('shows a skeleton while each section loads', async () => {
		renderApp('/projects/boutique', { network: 'slow' })

		expect(
			await screen.findByText('Chargement des services'),
		).toBeInTheDocument()
		expect(screen.getByText('Chargement du quota')).toBeInTheDocument()
		expect(screen.getByText("Chargement de l'activité")).toBeInTheDocument()
		await expectAccessible()
		expect(await card(/boutique-db/)).toBeVisible()
	})

	it('recovers one section at a time', async () => {
		renderApp('/projects/boutique', { network: 'failing' })
		await userEvent.click(
			await screen.findByRole('button', { name: 'Réessayer' }),
		)

		const services = await section(/^Services/)
		await within(services).findByText('Les services ne sont pas arrivés.')
		await screen.findByText("Le quota n'est pas arrivé.")
		await screen.findByText("L'activité n'est pas arrivée.")
		await expectAccessible()
		await userEvent.click(
			within(services).getByRole('button', { name: 'Réessayer' }),
		)

		expect(await card(/boutique-db/)).toBeVisible()
		expect(screen.getByText("Le quota n'est pas arrivé.")).toBeVisible()
	})
})

describe('service list', () => {
	it.each([
		['db', 'Bases de données', ['boutique-db', 'catalogue-db']],
		['storage', 'Stockage', ['photos-produits']],
		['app', 'Applications', ['boutique-web', 'boutique-api', 'envoi-mails']],
	])('keeps only the services of type %s', async (type, title, names) => {
		renderApp(`/projects/boutique/services?type=${type}`)

		const main = await screen.findByRole('main')
		await within(main).findByRole('heading', { level: 1, name: title })
		for (const name of names)
			await within(main).findByRole('link', { name: new RegExp(name) })
		expect(within(main).getAllByRole('listitem')).toHaveLength(names.length)
		await expectAccessible()
	})

	it('lists every service when the type is unknown', async () => {
		renderApp('/projects/boutique/services?type=cache')

		expect(
			await screen.findByRole('heading', { level: 1, name: 'Services' }),
		).toBeVisible()
	})

	it('says what to do when the project has none', async () => {
		renderApp('/projects/prototype/services?type=db')

		expect(
			await screen.findByText(/Aucune base de données dans ce projet/),
		).toBeVisible()
	})
})
