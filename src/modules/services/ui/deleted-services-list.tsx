import type { ReactNode } from 'react'
import { formatDayAndZonedTime } from '#/shared/domain/moment'
import type { DeletedService } from '../domain/deleted-service'
import { texts } from '../texts'

interface DeletedServicesListProps {
	readonly services: readonly DeletedService[]
	readonly action: (service: DeletedService) => ReactNode
}

export function DeletedServicesList({
	services,
	action,
}: DeletedServicesListProps) {
	return (
		<ul className="border-border border-t text-[14px]">
			{services.map((service) => {
				const { kind, name, deletedAt, recoverableUntil } = service
				return (
					<li
						key={name}
						className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-border border-b py-3"
					>
						<div className="min-w-0">
							<p className="break-words">
								<span className="font-medium">{name}</span>{' '}
								<span className="text-muted">· {texts.kinds[kind].name}</span>
							</p>
							<p className="mt-0.5 text-muted tabular-nums">
								{texts.deleted.since(
									kind,
									formatDayAndZonedTime(deletedAt),
									recoverableUntil && formatDayAndZonedTime(recoverableUntil),
								)}
							</p>
						</div>
						{action(service)}
					</li>
				)
			})}
		</ul>
	)
}
