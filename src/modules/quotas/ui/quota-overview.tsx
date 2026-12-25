import type { Loading } from '#/shared/ui/loadable'
import { Section } from '#/shared/ui/section'
import type { Quota } from '../domain/quota'
import { texts } from '../texts'
import { QuotaReading } from './quota-reading'

export function QuotaOverview({ quota }: { readonly quota: Loading<Quota> }) {
	return (
		<Section id="quota" {...texts.section}>
			<QuotaReading quota={quota} />
		</Section>
	)
}
