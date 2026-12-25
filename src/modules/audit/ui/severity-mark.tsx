import type { Severity } from '../domain/audit-entry'
import { texts } from '../texts'

const marks = {
	info: { shape: 'M6 3a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', ink: 'fill-muted' },
	attention: { shape: 'M6 1 11.5 11H.5z', ink: 'fill-attention' },
	error: { shape: 'M1.5 1.5h9v9h-9z', ink: 'fill-danger' },
} as const satisfies Record<Severity, unknown>

/** A shape of its own for each severity, for who does not see the colours. */
export function SeverityMark({ severity }: { readonly severity: Severity }) {
	const { shape, ink } = marks[severity]
	return (
		<svg
			width="12"
			height="12"
			viewBox="0 0 12 12"
			role="img"
			aria-label={texts.journal.severities[severity]}
			className={ink}
		>
			<path d={shape} />
		</svg>
	)
}
