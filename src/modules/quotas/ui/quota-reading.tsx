import {
	formatAmount,
	formatQuantity,
	isPlural,
} from '#/shared/domain/resources'
import { Loadable, type Loading } from '#/shared/ui/loadable'
import { type Quota, remaining } from '../domain/quota'
import { texts } from '../texts'
import { QuotaGauges, QuotaGaugesSkeleton } from './quota-gauges'

export function QuotaReading({ quota }: { readonly quota: Loading<Quota> }) {
	return (
		<Loadable source={quota} texts={texts} skeleton={<QuotaGaugesSkeleton />}>
			{(loaded) => (
				<QuotaGauges
					allowance={loaded}
					left={(kind) => {
						const left = remaining(loaded, kind)
						return texts.remaining(
							formatQuantity(kind, left),
							isPlural(kind, left),
						)
					}}
					taken={(kind) =>
						texts.used(
							formatQuantity(kind, loaded.used[kind]),
							isPlural(kind, loaded.used[kind]),
							formatAmount(kind, loaded.limit[kind]),
						)
					}
				/>
			)}
		</Loadable>
	)
}
