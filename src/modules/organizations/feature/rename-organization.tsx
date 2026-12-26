import { useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { button } from '#/shared/ui/button-styles'
import { Dialog } from '#/shared/ui/dialog'
import { NameForm } from '#/shared/ui/name-form'
import {
	isOrganizationNameTaken,
	type Organization,
} from '../domain/organization'
import { useRenameOrganization } from '../hooks/use-organizations'
import { texts } from '../texts'

export function RenameOrganization({
	organization,
}: {
	readonly organization: Organization
}) {
	const [renamed, setRenamed] = useState('')
	return (
		<>
			<Dialog
				trigger={
					<button type="button" className={button({ intent: 'secondary' })}>
						{texts.rename.open}
					</button>
				}
				title={texts.rename.title(organization.name)}
				description={texts.rename.description}
			>
				{(close) => (
					<RenameOrganizationForm
						organization={organization}
						onRenamed={({ name }) => {
							close()
							setRenamed(texts.rename.done(name))
						}}
					/>
				)}
			</Dialog>
			<span role="status" className="sr-only">
				{renamed}
			</span>
		</>
	)
}

function RenameOrganizationForm({
	organization,
	onRenamed,
}: {
	readonly organization: Organization
	readonly onRenamed: (organization: Organization) => void
}) {
	const router = useRouter()
	return (
		<NameForm
			field={texts.name}
			isTaken={isOrganizationNameTaken}
			initialName={organization.name}
			texts={texts.rename}
			change={useRenameOrganization(organization.id)}
			onChanged={(renamed) => {
				onRenamed(renamed)
				void router.invalidate()
			}}
		/>
	)
}
