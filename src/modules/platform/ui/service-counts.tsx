import {
	countByKind,
	type PlacedService,
} from '#/modules/services/domain/service'
import { Card } from '#/shared/ui/card'
import { Loadable, type Loading } from '#/shared/ui/loadable'
import { PixelIcon } from '#/shared/ui/pixel-icon'
import { Skeleton } from '#/shared/ui/skeleton'
import { texts } from '../texts'

const kinds = ['db', 'storage', 'app'] as const

export function ServiceCounts({
	services,
}: {
	readonly services: Loading<readonly PlacedService[]>
}) {
	return (
		<Card
			title={texts.services.title}
			aside={services.data && texts.services.total(services.data.length)}
		>
			<Loadable
				source={services}
				texts={texts.services}
				skeleton={<Skeleton className="mx-3.5 mb-3.5 h-[42px]" />}
			>
				{(loaded) => {
					const counts = countByKind(loaded.map(({ service }) => service))
					return (
						<ul className="grid grid-cols-3 gap-2 border-hairline border-t px-3.5 py-2.5">
							{kinds.map((kind) => (
								<li key={kind} className="flex items-center gap-2.5">
									<PixelIcon name={kind} size={24} />
									<span className="text-[12px] text-muted">
										<span className="block font-semibold text-[15px] text-foreground tabular-nums leading-tight">
											{counts[kind]}
										</span>{' '}
										{texts.services.kinds[kind]}
									</span>
								</li>
							))}
						</ul>
					)
				}}
			</Loadable>
		</Card>
	)
}
