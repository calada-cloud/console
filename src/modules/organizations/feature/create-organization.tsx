import type { ReactNode } from 'react'
import { Dialog } from '#/shared/ui/dialog'
import type { Organization } from '../domain/organization'
import { useCreateOrganization } from '../hooks/use-organizations'
import { texts } from '../texts'
import { OrganizationNameForm } from './organization-name-form'

interface CreateOrganizationProps {
	readonly trigger: ReactNode
	readonly onCreated: (organization: Organization) => void
}

export function CreateOrganization({
	trigger,
	onCreated,
}: CreateOrganizationProps) {
	return (
		<Dialog
			trigger={trigger}
			title={texts.create.title}
			description={texts.create.description}
		>
			{(close) => (
				<CreateOrganizationForm
					onCreated={(organization) => {
						close()
						onCreated(organization)
					}}
				/>
			)}
		</Dialog>
	)
}

function CreateOrganizationForm({
	onCreated,
}: Pick<CreateOrganizationProps, 'onCreated'>) {
	return (
		<OrganizationNameForm
			initialName=""
			texts={texts.create}
			change={useCreateOrganization()}
			onChanged={onCreated}
		/>
	)
}
