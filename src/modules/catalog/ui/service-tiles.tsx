import { Link } from '@tanstack/react-router'
import type { ServiceKind } from '#/modules/services/domain/service-kind'
import type { ProjectId } from '#/shared/domain/identifiers'
import { RaisedIcon } from '#/shared/ui/raised-icon'
import type { AvailableEntry } from '../domain/catalog'

const decorations = {
	db: { tilt: 'left', line: 'left-[28%]' },
	app: { tilt: 'right', line: 'left-[70%]' },
	storage: { tilt: 'none', line: 'left-[24%]' },
} as const satisfies Record<ServiceKind, object>

interface ServiceTilesProps {
	readonly project: ProjectId
	readonly entries: readonly AvailableEntry[]
}

export function ServiceTiles({ project, entries }: ServiceTilesProps) {
	return (
		<ul className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-3">
			{entries.map(({ id, title, summary }) => {
				const { tilt, line } = decorations[id]
				return (
					<li key={id}>
						<Link
							to="/projects/$project/create/$service"
							params={{ project: project, service: id }}
							className="squircle relative flex h-[204px] flex-col justify-end overflow-hidden rounded-[14px] border border-transparent bg-tile p-[18px] hover:border-input"
						>
							<span
								aria-hidden
								className="absolute inset-x-0 top-[74px] h-px bg-track"
							/>
							<span
								aria-hidden
								className={`absolute top-0 bottom-[76px] w-px bg-track ${line}`}
							/>
							<span className="absolute inset-x-0 top-6 flex justify-center">
								<RaisedIcon name={id} size="large" tilt={tilt} />
							</span>
							<span className="relative font-semibold text-[15px]">
								{title}
							</span>
							<span className="relative mt-[3px] text-subtle">{summary}</span>
						</Link>
					</li>
				)
			})}
		</ul>
	)
}
