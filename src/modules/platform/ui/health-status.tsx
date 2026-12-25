import type { Health } from '../domain/watch-list'
import { texts } from '../texts'

export function HealthStatus({ health }: { readonly health: Health }) {
	const working = health.state === 'working'
	return (
		<p className="flex min-h-7 items-center gap-2 rounded-[8px] bg-secondary px-3">
			<span
				aria-hidden
				className={`size-1.5 rounded-full ${working ? 'bg-success' : 'bg-danger'}`}
			/>
			{texts.health(health)}
		</p>
	)
}
