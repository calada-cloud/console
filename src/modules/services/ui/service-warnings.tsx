import { formatDayAndZonedTime } from '#/shared/domain/moment'
import { availabilityOf, backupOf, refusalOf } from '../domain/service'
import type { ServiceDetails } from '../domain/service-details'
import { texts } from '../texts'

export function ServiceWarnings({
	details: { service, backups },
}: {
	readonly details: ServiceDetails
}) {
	const availability = availabilityOf(service)
	const refusal = refusalOf(service)
	const notBackedUp =
		service.kind === 'db' && backupOf(service).state === 'missing'
	const lastBackup = backups.at(-1)

	if (availability.state !== 'failed' && refusal === undefined && !notBackedUp)
		return null

	return (
		<ul className="flex flex-col gap-2 text-[14px] leading-normal">
			{availability.state === 'failed' && (
				<li className="squircle rounded-[14px] bg-tile px-4 py-3 text-danger-ink">
					{availability.message}
				</li>
			)}
			{refusal !== undefined && (
				<li className="squircle rounded-[14px] bg-attention-soft px-4 py-3">
					{texts.refused(refusal)}
				</li>
			)}
			{notBackedUp && (
				<li className="squircle rounded-[14px] bg-attention-soft px-4 py-3">
					<strong className="font-semibold">{texts.details.notBackedUp}</strong>{' '}
					{lastBackup
						? texts.details.lastBackup(formatDayAndZonedTime(lastBackup))
						: texts.details.noBackup}
				</li>
			)}
		</ul>
	)
}
