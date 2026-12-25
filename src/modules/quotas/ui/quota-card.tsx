import { Link } from '@tanstack/react-router'
import type { Project } from '#/modules/session/domain/session'
import { formatQuantity, isPlural } from '#/shared/domain/resources'
import { Gauge } from '#/shared/ui/gauge'
import { type Quota, remaining, usedShare } from '../domain/quota'
import { texts } from '../texts'

interface QuotaCardProps {
	readonly project: Project
	readonly quota: Quota
}

export function QuotaCard({ project, quota }: QuotaCardProps) {
	const left = remaining(quota, 'memory')
	return (
		<Link
			to="/projects/$project"
			params={{ project: project.id }}
			hash="quota"
			activeOptions={{ exact: true, includeHash: true }}
			className="squircle flex flex-col gap-2 rounded-[12px] border border-border bg-surface p-3.5 hover:border-border-strong"
		>
			<span className="font-semibold">
				{texts.freeMemory(
					formatQuantity('memory', left),
					isPlural('memory', left),
				)}
			</span>
			<Gauge share={usedShare(quota, 'memory')} />
			<span className="text-[12px] text-muted">
				{texts.quotaOf(project.team.name)}
			</span>
		</Link>
	)
}
