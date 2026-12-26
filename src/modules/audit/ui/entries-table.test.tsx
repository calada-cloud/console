import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { organizationId, serviceName } from '#/shared/domain/identifiers'
import type { AuditEntry } from '../domain/audit-entry'
import { EntriesTable } from './entries-table'

const entries = Array.from(
	{ length: 10_000 },
	(_, index): AuditEntry => ({
		id: `evt_${index}`,
		at: new Date(2027, 0, 12, 12, 0, 0, -index * 1_000),
		actor: { name: `app-${index}`, kind: 'application' },
		organization: { id: organizationId('north'), name: 'North' },
		team: 'Atelier',
		origin: { address: '10.42.0.7', via: 'application' },
		action: 'db.connect',
		outcome: 'allowed',
		service: serviceName('web-db'),
	}),
)

afterEach(() => {
	vi.restoreAllMocks()
})

const tableOf = (shown: readonly AuditEntry[], openEntry?: string) => (
	<EntriesTable
		entries={shown}
		openEntry={openEntry}
		query={{ filters: [], words: [] }}
		canReadMore={false}
		onOpen={vi.fn()}
		onFilter={vi.fn()}
		onReadMore={vi.fn()}
	/>
)

describe('entries table', () => {
	it('draws only what the screen shows out of 10,000 entries', () => {
		vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(31)
		const onReadMore = vi.fn()

		render(
			<EntriesTable
				entries={entries}
				openEntry="evt_3"
				query={{ filters: [], words: [] }}
				canReadMore
				onOpen={vi.fn()}
				onFilter={vi.fn()}
				onReadMore={onReadMore}
			/>,
		)

		expect(
			screen.getAllByRole('button', { name: /^Connexion/ }).length,
		).toBeLessThan(60)
		expect(screen.getByRole('table')).toHaveAttribute('aria-rowcount', '10001')
		expect(screen.getByText('app-3, application')).toBeVisible()
		expect(onReadMore).not.toHaveBeenCalled()
	})

	it('shows an entry with only what the API says', () => {
		vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(31)

		render(
			tableOf(
				[
					{
						id: 'evt_bare',
						at: new Date(2027, 0, 12, 12),
						actor: { name: 'Ada' },
						action: 'other',
						contractAction: 'organization.create',
						outcome: 'failed',
						errorCode: 'unavailable',
					},
				],
				'evt_bare',
			),
		)

		expect(screen.getByText('organization.create')).toBeVisible()
		expect(screen.getByText('Ada', { selector: 'dd' })).toBeVisible()
		expect(screen.queryByText('Origine')).toBeNull()
		expect(screen.queryByText('Organisation', { selector: 'dt' })).toBeNull()
		expect(
			screen.getAllByRole('button', { name: /^Filtrer sur/ }),
		).toHaveLength(1)
	})
})
