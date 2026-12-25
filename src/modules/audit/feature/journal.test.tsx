import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { expectAccessible } from '#/app/testing/expect-accessible'
import { renderApp } from '#/app/testing/render-app'
import * as files from '#/shared/ui/save-file'

const table = () => screen.findByRole('table')

const rowOf = async (name: RegExp) =>
	(await within(await table()).findByRole('button', { name })).closest('tr')

const query = () => screen.getByRole('textbox', { name: 'Requête' })

// jsdom draws nothing: without a height, the table does not know which rows show.
beforeEach(() => {
	vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(31)
})

afterEach(() => {
	vi.useRealTimers()
	vi.restoreAllMocks()
})

describe('journal', () => {
	it('shows the entries of the last day, their number and the filters', async () => {
		renderApp('/infra/audit')

		expect(await rowOf(/^Base créée, Marc Lefort$/)).toHaveTextContent(
			/^\d\d\/\d\d \d\d:\d\d:\d\d\.\d{3}Marc LefortBase crééedb\.createprevisions-db$/,
		)
		const count = screen.getByText(/^\d+ entrées$/).textContent
		const total = Number.parseInt(count ?? '', 10)
		expect(screen.getByText(`${total} sur ${total}`)).toBeVisible()
		expect(
			screen.getByRole('img', {
				name: `${total} entrées, 2 en attention, 1 en erreur`,
			}),
		).toBeVisible()
		expect(screen.getByRole('radio', { name: '24 h' })).toBeChecked()
		expect(
			within(screen.getByRole('group', { name: 'Gravité' }))
				.getAllByRole('checkbox')
				.map((box) => box.closest('label')?.textContent),
		).toEqual([`Info${total - 3}`, 'Attention2', 'Erreur1'])
		await expectAccessible()
	})

	it('filters from the panel, and writes the query and the URL', async () => {
		const { router } = renderApp('/infra/audit')
		await table()

		await userEvent.click(
			await screen.findByRole('checkbox', { name: /^Attention/ }),
		)
		await userEvent.click(
			await screen.findByRole('checkbox', { name: /^Produit web/ }),
		)

		expect(await screen.findByText('2 entrées')).toBeVisible()
		expect(query()).toHaveValue('gravite:attention equipe:"Produit web"')
		expect(router.state.location.search).toEqual({
			query: 'gravite:attention equipe:"Produit web"',
		})
		expect(
			await rowOf(/^Création refusée, 16\sGo maximum, Tom Nguyen$/),
		).toBeVisible()

		await userEvent.click(screen.getByRole('button', { name: 'Effacer' }))
		expect(router.state.location.search).toEqual({})
	})

	it('filters while one types', async () => {
		renderApp('/infra/audit')
		await table()

		await userEvent.type(query(), 'gravite:erreur lea')

		expect(await screen.findByText('1 entrée')).toBeVisible()
		expect(screen.getByRole('checkbox', { name: /^Erreur/ })).toBeChecked()
	})

	it('opens an entry, filters on it and copies it', async () => {
		const user = userEvent.setup()
		const { router } = renderApp('/infra/audit?query=gravite%3Aerreur')
		const entry = await screen.findByRole('button', {
			name: /^Mise en ligne échouée/,
		})

		await user.click(entry)

		expect(entry).toHaveAttribute('aria-expanded', 'true')
		expect(router.state.location.search).toMatchObject({
			entry: expect.stringMatching(/^evt_/),
		})
		expect(screen.getByText('Échec')).toBeVisible()
		expect(screen.getByText('Léa Martin, personne')).toBeVisible()
		await expectAccessible()

		await user.click(screen.getByRole('button', { name: 'Copier le JSON' }))
		expect(await screen.findByText('Copié')).toBeVisible()
		expect(JSON.parse(await navigator.clipboard.readText())).toMatchObject({
			gravite: 'erreur',
			acteur: { nom: 'Léa Martin', type: 'personne' },
			ressource: 'boutique-api',
		})

		await user.click(
			screen.getByRole('button', { name: 'Filtrer sur boutique-api' }),
		)
		expect(query()).toHaveValue('gravite:erreur ressource:boutique-api')
		expect(
			await screen.findByRole('button', {
				name: 'Ne plus filtrer sur boutique-api',
			}),
		).toBeVisible()
	})

	it('gives the same screen back from its URL', async () => {
		const first = renderApp('/infra/audit?period=7d&query=type%3Asyst%C3%A8me')
		await userEvent.click(
			(await screen.findAllByRole('button', { name: /^Sauvegarde/ })).at(-1) ??
				document.body,
		)
		const { href } = first.router.state.location
		const opened = screen.getByRole('button', { expanded: true })
		const name = opened.closest('tr')?.textContent
		first.unmount()

		renderApp(href)

		await table()
		expect(
			screen
				.getByRole('button', { name: /^Sauvegarde/, expanded: true })
				.closest('tr'),
		).toHaveTextContent(name ?? '')
		expect(screen.getByRole('radio', { name: '7 jours' })).toBeChecked()
		expect(query()).toHaveValue('type:système')
	})

	it('says when the entry of a link is not in the results', async () => {
		renderApp('/infra/audit?entry=evt_ailleurs')

		expect(
			await screen.findByText(
				"L'entrée evt_ailleurs n'est pas dans ces résultats.",
			),
		).toBeVisible()
	})

	it('tells an owner what happens in their organization only', async () => {
		renderApp('/organizations/exemple-labo/audit?period=7d')
		await table()
		const teams = within(await screen.findByRole('group', { name: 'Équipe' }))
		expect(teams.getAllByRole('checkbox')).toHaveLength(1)
		expect(teams.getByRole('checkbox', { name: /^Recherche/ })).toBeVisible()
		expect(screen.queryByRole('group', { name: 'Organisation' })).toBeNull()
		expect(screen.getByText('Organisation Exemple Labo')).toBeVisible()
		await expectAccessible()
	})

	it.each([
		['/organizations/exemple/audit', 'karim.haddad', 'Journal'],
		['/organizations/exemple/audit', 'lea.martin', 'Accès refusé'],
		['/organizations/exemple-labo/audit', 'karim.haddad', 'Page introuvable'],
	] as const)('opens %s to %s as « %s »', async (path, accountId, title) => {
		renderApp(path, { accountId })

		expect(
			await screen.findByRole('heading', { level: 1, name: title }),
		).toBeVisible()
	})

	it('says what to do when nothing matches', async () => {
		renderApp('/infra/audit?query=introuvable')

		expect(
			await screen.findByText(
				'Aucune entrée sur cette période. Élargis la période ou efface la requête.',
			),
		).toBeVisible()
		await expectAccessible()
	})

	it('adds the entries as they arrive, until it is stopped', async () => {
		renderApp('/infra/audit')
		await table()
		const live = screen.getByRole('button', { name: 'En direct' })
		const total = async () =>
			Number.parseInt(
				(await screen.findByText(/^\d+ entrées$/)).textContent ?? '',
				10,
			)
		const before = await total()

		vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
		fireEvent.click(live)
		expect(live).toHaveAttribute('aria-pressed', 'true')
		await waitFor(() => expect(vi.getTimerCount()).toBeGreaterThan(0))
		vi.advanceTimersByTime(2_400)
		vi.useRealTimers()

		await screen.findByText(`${before + 1} entrées`)
		await screen.findByText(`${before + 1} sur ${before + 1}`)
		fireEvent.click(live)
		expect(live).toHaveAttribute('aria-pressed', 'false')
	})

	it('exports what the filter keeps', async () => {
		const save = vi.spyOn(files, 'saveFile').mockImplementation(() => {})
		renderApp('/infra/audit?query=gravite%3Aattention')
		await table()

		await userEvent.click(screen.getByRole('button', { name: 'Exporter' }))

		await waitFor(() => expect(save).toHaveBeenCalledOnce())
		const [name, type, content] = save.mock.calls[0] ?? []
		expect(name).toMatch(/^journal-\d{4}-\d\d-\d\d\.json$/)
		expect(type).toBe('application/json')
		expect(JSON.parse(content ?? '')).toEqual([
			expect.objectContaining({ action: 'db.write', resultat: 'refuse' }),
			expect.objectContaining({ action: 'db.create', resultat: 'refuse' }),
		])
	})

	it('retries each part that fails, and says when live or export break', async () => {
		renderApp('/infra/audit', { network: 'failing' })
		await userEvent.click(
			await screen.findByRole('button', { name: 'Réessayer' }),
		)

		await screen.findByText('Les comptages ne sont pas arrivés.')
		const entries = screen.getByRole('region', { name: 'Journal' })
		await within(entries).findByText('Les entrées ne sont pas arrivées.')
		await expectAccessible()
		await userEvent.click(
			within(entries).getByRole('button', { name: 'Réessayer' }),
		)
		expect(await within(entries).findByRole('table')).toBeVisible()

		await userEvent.click(screen.getByRole('button', { name: 'En direct' }))
		expect(
			await screen.findByText("Le suivi en direct s'est coupé."),
		).toBeVisible()
		await userEvent.click(screen.getByRole('button', { name: 'Exporter' }))
		expect(
			await screen.findByText("L'export n'a pas abouti. Réessaie."),
		).toBeVisible()
	})

	it('shows skeletons while it loads', async () => {
		renderApp('/infra/audit', { network: 'slow' })

		expect(
			await screen.findByText('Chargement des entrées'),
		).toBeInTheDocument()
		await expectAccessible()
		expect(await table()).toBeVisible()
	})
})
