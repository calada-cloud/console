import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import type { ProjectId } from '#/shared/domain/identifiers'
import { formatZonedMoment } from '#/shared/domain/moment'
import { formatQuantity } from '#/shared/domain/resources'
import { PixelIcon } from '#/shared/ui/pixel-icon'
import {
	availabilityOf,
	backupOf,
	type Database,
	refusalOf,
	type Service,
} from '../domain/service'
import { texts } from '../texts'
import { ServiceStatus } from './service-status'

interface ServiceCardProps {
	readonly project: ProjectId
	readonly service: Service
	readonly now: Date
}

const count = new Intl.NumberFormat('fr-FR')

export function ServiceCard({ project, service, now }: ServiceCardProps) {
	const availability = availabilityOf(service)
	const refusal = refusalOf(service)

	return (
		<Link
			to="/projects/$project/services/$name"
			params={{ project: project, name: service.name }}
			className="squircle flex h-full flex-col gap-3 rounded-[14px] bg-tile p-4 hover:bg-rail-accent"
		>
			<span className="flex items-center justify-between">
				<span className="flex size-14 items-center justify-center rounded-[8px] bg-surface shadow-tile">
					<PixelIcon name={service.kind} size={36} />
				</span>
				<ServiceStatus service={service} />
			</span>
			<span className="flex-1">
				<span className="block truncate font-semibold text-[16px]">
					{service.name}
				</span>
				<span className="mt-[3px] block text-[13px] text-subtle">
					{texts.kinds[service.kind].name}
				</span>
				{availability.state === 'failed' && (
					<span className="mt-1.5 block text-[13px] text-danger-ink">
						{availability.message}
					</span>
				)}
				{refusal !== undefined && (
					<span className="mt-1.5 block text-[13px] text-attention-ink">
						{texts.refused(refusal)}
					</span>
				)}
			</span>
			<span className="flex justify-between gap-3 border-track border-t pt-3 text-[13px] text-subtle">
				<span className="flex-none">{sizeOf(service)}</span>
				<span className="min-w-0 text-right">{noteOf(service, now)}</span>
			</span>
		</Link>
	)
}

function sizeOf({ kind, resources }: Service): string {
	return kind === 'storage'
		? formatQuantity('storage', resources.storage)
		: texts.memory(formatQuantity('memory', resources.memory))
}

function noteOf(service: Service, now: Date): ReactNode {
	switch (service.kind) {
		case 'db':
			return <BackupNote database={service} now={now} />
		case 'storage':
			return texts.files(service.fileCount, count.format(service.fileCount))
		case 'app':
			return service.publicHost ?? texts.privateApp
	}
}

interface BackupNoteProps {
	readonly database: Database
	readonly now: Date
}

function BackupNote({ database, now }: BackupNoteProps) {
	const backup = backupOf(database)
	switch (backup.state) {
		case 'done':
			return texts.backedUp(formatZonedMoment(backup.at, now))
		case 'missing':
			return (
				<strong className="font-semibold text-attention-ink">
					{texts.notBackedUp}
				</strong>
			)
		case 'unconfirmed':
			return texts.backupUnconfirmed
	}
}
