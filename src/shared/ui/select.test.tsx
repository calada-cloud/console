import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { SelectInput } from './select-input'

const people = ['Marc Lefort', 'Marie Petit', 'Tom Nguyen']

function Person() {
	const [value, setValue] = useState('')
	return (
		<main>
			<h1>Équipe</h1>
			<SelectInput
				name="person"
				label="Personne"
				placeholder="Choisis"
				value={value}
				groups={[
					{ label: 'Applications', options: [] },
					{
						label: 'Membres',
						options: people.map((name) => ({ value: name, label: name })),
					},
				]}
				error={undefined}
				onChange={setValue}
			/>
			<button type="button">Suivant</button>
		</main>
	)
}

const renderSelect = () => {
	render(<Person />)
	return screen.getByRole('combobox', { name: 'Personne' })
}
const active = (select: HTMLElement) =>
	document.getElementById(select.getAttribute('aria-activedescendant') ?? '')

describe('select', () => {
	it('is used with the keyboard, without losing the focus', async () => {
		const select = renderSelect()
		expect(select).toHaveTextContent('Choisis')

		await userEvent.tab()
		await userEvent.keyboard('{ArrowDown}{ArrowDown}')
		expect(select).toHaveFocus()
		expect(active(select)).toHaveTextContent('Marie Petit')
		expect(screen.getByRole('listbox', { name: 'Personne' })).toBeVisible()
		expect(screen.queryByRole('group', { name: 'Applications' })).toBeNull()

		await userEvent.keyboard('{Enter}')
		expect(select).toHaveTextContent('Marie Petit')
		expect(select).toHaveFocus()
		expect(screen.queryByRole('listbox')).toBeNull()

		await userEvent.keyboard('{Enter}')
		expect(
			screen.getByRole('option', { name: 'Marie Petit', selected: true }),
		).toBe(active(select))
	})

	it('finds a name from its first letters, spaces included', async () => {
		const select = renderSelect()
		await userEvent.tab()

		await userEvent.keyboard('marc l')
		expect(active(select)).toHaveTextContent('Marc Lefort')
		await userEvent.keyboard('{Enter}')
		expect(select).toHaveTextContent('Marc Lefort')
	})

	it.each([
		['{Escape}', 'Personne'],
		['{Tab}', 'Suivant'],
	])('leaves with %s without choosing', async (key, focused) => {
		const select = renderSelect()
		await userEvent.click(select)
		await userEvent.keyboard(`{ArrowDown}${key}`)

		expect(screen.queryByRole('listbox')).toBeNull()
		expect(select).toHaveTextContent('Choisis')
		expect(document.activeElement).toHaveAccessibleName(focused)
	})
})
