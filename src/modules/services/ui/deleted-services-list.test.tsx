import { render, screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { serviceName } from '#/shared/domain/identifiers'
import { DeletedServicesList } from './deleted-services-list'

it('promises no date that the platform has not confirmed', () => {
	render(
		<DeletedServicesList
			services={[
				{
					kind: 'storage',
					name: serviceName('photos'),
					deletedAt: new Date(2027, 0, 1, 14, 5),
				},
			]}
			action={() => null}
		/>,
	)

	expect(screen.getByRole('listitem')).toHaveTextContent(
		/Supprimé le 1er janvier à 14:05 .+\. Aucune date d'effacement n'est confirmée\./,
	)
})
