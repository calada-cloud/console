import { needsAttention, type Service } from '../domain/service'
import { texts } from '../texts'

export function ServicesSummary({
	services,
}: {
	readonly services: readonly Service[]
}) {
	return (
		<span className="text-foreground">
			{texts.summary(services.length, services.filter(needsAttention).length)}
		</span>
	)
}
