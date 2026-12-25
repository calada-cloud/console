import type { ReactNode } from 'react'
import { RaisedIcon } from '#/shared/ui/raised-icon'
import type { ServiceDetails } from '../domain/service-details'
import { texts } from '../texts'
import { ServiceStatus } from './service-status'

interface ServiceHeadingProps {
	readonly details: ServiceDetails
	readonly action: ReactNode
}

const count = new Intl.NumberFormat('fr-FR')

export function ServiceHeading({ details, action }: ServiceHeadingProps) {
	return (
		<header className="flex flex-wrap items-center justify-between gap-5">
			<div className="flex min-w-0 items-center gap-5">
				<RaisedIcon name={details.service.kind} size="medium" tilt="left" />
				<div className="min-w-0">
					<h1 className="break-words text-page-title">
						{details.service.name}
					</h1>
					<div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[14px]">
						<ServiceStatus service={details.service} />
						<p className="text-muted">{descriptionOf(details)}</p>
					</div>
				</div>
			</div>
			{action}
		</header>
	)
}

function descriptionOf({
	service,
	version,
	createdBy,
}: ServiceDetails): ReactNode {
	switch (service.kind) {
		case 'db':
			return texts.details.database(version, createdBy)
		case 'storage':
			return texts.details.storage(
				texts.files(service.fileCount, count.format(service.fileCount)),
				createdBy,
			)
		case 'app':
			return (
				<>
					{service.publicHost ? (
						<>
							{texts.details.publicApp}{' '}
							<a
								href={`https://${service.publicHost}`}
								className="font-medium text-link underline-offset-2 hover:underline"
							>
								{service.publicHost}
							</a>
						</>
					) : (
						texts.details.privateApp
					)}
					, {texts.details.appAuthor(createdBy)}
				</>
			)
	}
}
