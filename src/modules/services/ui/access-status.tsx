import type { AccessState } from '../domain/access'
import { texts } from '../texts'
import { StatusLabel, type Tone } from './status-label'

const tones: Readonly<Record<AccessState, Tone>> = {
	confirmed: 'success',
	inactive: 'attention',
	unconfirmed: 'running',
}

/** About the whole list: the platform does not answer for each person. */
export function AccessStatus({ state }: { readonly state: AccessState }) {
	return (
		<div aria-live="polite">
			<StatusLabel tone={tones[state]}>
				{texts.access.states[state]}
			</StatusLabel>
		</div>
	)
}
