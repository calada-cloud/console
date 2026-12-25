import { Link } from '@tanstack/react-router'
import { cva } from 'class-variance-authority'
import type { ProjectId } from '#/shared/domain/identifiers'
import { PixelIcon } from '#/shared/ui/pixel-icon'
import {
	type CatalogEntry,
	isAvailable,
	type UnavailableEntry,
} from '../domain/catalog'
import { texts } from '../texts'

const card = cva(
	'squircle flex h-full min-h-[72px] items-center gap-[13px] rounded-[11px] border border-border px-3.5 py-3',
	{ variants: { open: { true: 'bg-surface hover:border-input', false: '' } } },
)

const badge = cva(
	'whitespace-nowrap rounded-[5px] px-[7px] py-px font-medium text-[12px]',
	{
		variants: {
			availability: {
				soon: 'bg-secondary text-soft',
				'on-request': 'bg-attention-soft text-attention-ink',
			},
		},
	},
)

interface ServiceEntriesProps {
	readonly project: ProjectId
	readonly entries: readonly CatalogEntry[]
}

export function ServiceEntries({ project, entries }: ServiceEntriesProps) {
	return (
		<ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,290px),1fr))] gap-2.5">
			{entries.map((entry) => (
				<li key={entry.id}>
					{isAvailable(entry) ? (
						<Link
							to="/projects/$project/create/$service"
							params={{ project: project, service: entry.id }}
							className={card({ open: true })}
						>
							<EntryContent entry={entry} />
						</Link>
					) : (
						<div className={card({ open: false })}>
							<EntryContent entry={entry} unavailable={entry.availability} />
						</div>
					)}
				</li>
			))}
		</ul>
	)
}

interface EntryContentProps {
	readonly entry: CatalogEntry
	readonly unavailable?: UnavailableEntry['availability']
}

function EntryContent({ entry, unavailable }: EntryContentProps) {
	return (
		<>
			<span className="flex size-[46px] flex-none items-center justify-center rounded-[8px] bg-tile">
				<PixelIcon name={entry.id} size={30} />
			</span>
			<span className="min-w-0 flex-1">
				<span className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold text-[14px]">
					{entry.title}{' '}
					{unavailable && (
						<span className={badge({ availability: unavailable })}>
							{texts.unavailable[unavailable]}
						</span>
					)}
				</span>
				<span className="mt-0.5 block text-muted">{entry.summary}</span>
			</span>
		</>
	)
}
