import { Link, type LinkProps, linkOptions } from '@tanstack/react-router'
import { severityWords, writeQuery } from '#/modules/audit/domain/audit-query'
import { usedShare } from '#/modules/quotas/domain/quota'
import { availabilityOf } from '#/modules/services/domain/service'
import { type Team, teamOfProject } from '#/modules/teams/domain/team'
import {
	formatAmount,
	formatQuantity,
	formatShare,
} from '#/shared/domain/resources'
import { Card } from '#/shared/ui/card'
import { Loadable, type Loading } from '#/shared/ui/loadable'
import { Skeleton } from '#/shared/ui/skeleton'
import type { WatchedItem } from '../domain/watch-list'
import { texts } from '../texts'

const refusedQuery = writeQuery({
	filters: [{ field: 'severity', value: severityWords.attention }],
	words: [],
})

interface WatchListCardProps {
	readonly source: Loading<{
		readonly items: readonly WatchedItem[]
		readonly teams: readonly Team[]
	}>
}

interface WatchedLine {
	readonly tone: 'attention' | 'danger'
	readonly title: string
	readonly detail: string
	readonly link?: LinkProps
}

export function WatchListCard({ source }: WatchListCardProps) {
	return (
		<Card title={texts.watch.title}>
			<Loadable
				source={source}
				texts={texts.watch}
				skeleton={<Skeleton className="mx-3.5 mb-3.5 h-[240px]" />}
			>
				{({ items, teams }) =>
					items.length === 0 ? (
						<p className="border-hairline border-t px-3.5 py-2.5 text-muted">
							{texts.watch.empty}
						</p>
					) : (
						<ul>
							{items
								.map((item) => lineOf(item, teams))
								.map((line) => (
									<li key={line.title} className="border-hairline border-t">
										<Line {...line} />
									</li>
								))}
						</ul>
					)
				}
			</Loadable>
		</Card>
	)
}

function Line({ tone, title, detail, link }: WatchedLine) {
	const layout = 'flex items-center gap-2.5 px-3.5 py-2'
	const content = (
		<>
			<span
				aria-hidden
				className={`size-[7px] flex-none rounded-full ${tone === 'danger' ? 'bg-danger' : 'bg-attention'}`}
			/>
			<span className="min-w-0 break-words">
				<span className="block font-medium">{title}</span>
				<span className="block text-[12px] text-muted">{detail}</span>
			</span>
		</>
	)
	return link ? (
		<Link
			{...link}
			className={`${layout} -outline-offset-2 hover:bg-secondary focus-visible:-outline-offset-2`}
		>
			{content}
		</Link>
	) : (
		<div className={layout}>{content}</div>
	)
}

function lineOf(item: WatchedItem, teams: readonly Team[]): WatchedLine {
	switch (item.reason) {
		case 'machine-offline':
			return {
				tone: 'danger',
				title: texts.watch.machineOffline(item.machine),
				detail: texts.watch.machineOfflineDetail,
			}
		case 'quota': {
			const { team, quota, resource } = item
			return {
				tone: 'attention',
				title: texts.watch.quota(
					team.name,
					formatShare(usedShare(quota, resource)),
					resource,
				),
				detail: texts.watch.quotaDetail(
					formatQuantity(resource, quota.used[resource]),
					formatAmount(resource, quota.limit[resource]),
				),
				link: linkOptions({
					to: '/organizations/$organization/teams/$team',
					params: { organization: team.organization.id, team: team.id },
				}),
			}
		}
		case 'refusals':
			return {
				tone: 'danger',
				title: texts.watch.refusals(item),
				detail: texts.watch.refusalsDetail(item),
				link: linkOptions({
					to: '/infra/audit',
					search: { query: refusedQuery },
				}),
			}
		default:
			return serviceLineOf(item, teams)
	}
}

function serviceLineOf(
	item: Extract<WatchedItem, { readonly service: unknown }>,
	teams: readonly Team[],
): WatchedLine {
	const { project, service } = item
	const team = teamOfProject(teams, project)?.name ?? project
	const link = linkOptions({
		to: '/projects/$project/services/$name',
		params: { project, name: service.name },
	})
	switch (item.reason) {
		case 'service-failed': {
			const availability = availabilityOf(service)
			return {
				tone: 'danger',
				title: texts.watch.serviceFailed(service.name),
				detail:
					availability.state === 'failed'
						? `${team}. ${availability.message}`
						: team,
				link,
			}
		}
		case 'service-unknown':
			return {
				tone: 'attention',
				title: texts.watch.serviceUnknown(service.name),
				detail: team,
				link,
			}
		case 'not-backed-up':
			return {
				tone: 'attention',
				title: texts.watch.notBackedUp(service.name),
				detail: team,
				link,
			}
		case 'disk':
			return {
				tone: 'attention',
				title: texts.watch.disk(service.name),
				detail: texts.watch.diskDetail(team, formatShare(item.share)),
				link,
			}
	}
}
