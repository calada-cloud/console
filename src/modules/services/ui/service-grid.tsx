import type { ProjectId } from '#/shared/domain/identifiers'
import { Skeleton } from '#/shared/ui/skeleton'
import type { Service } from '../domain/service'
import { ServiceCard } from './service-card'

const grid =
	'grid grid-cols-[repeat(auto-fill,minmax(min(100%,280px),1fr))] gap-3'

interface ServiceGridProps {
	readonly project: ProjectId
	readonly services: readonly Service[]
	readonly emptyText: string
	readonly now: Date
}

export function ServiceGrid({
	project,
	services,
	emptyText,
	now,
}: ServiceGridProps) {
	if (services.length === 0)
		return (
			<p className="squircle rounded-[14px] bg-tile p-4 text-[14px] text-soft">
				{emptyText}
			</p>
		)

	return (
		<ul className={grid}>
			{services.map((service) => (
				<li key={service.name}>
					<ServiceCard project={project} service={service} now={now} />
				</li>
			))}
		</ul>
	)
}

export function ServiceGridSkeleton() {
	return (
		<div className={grid}>
			<Skeleton className="h-[187px]" />
			<Skeleton className="h-[187px]" />
			<Skeleton className="h-[187px]" />
		</div>
	)
}
