import type { ServiceKind } from '#/modules/services/domain/service-kind'
import type { Maximum } from '../domain/rules'
import { texts } from '../texts'
import { type AdjustableTeam, QuotaHelp } from './quota-help'

interface MaximumNoticeProps {
	readonly kind: ServiceKind
	readonly maximum: Maximum
	readonly adjustableTeam: AdjustableTeam
}

export function MaximumNotice({
	kind,
	maximum,
	adjustableTeam,
}: MaximumNoticeProps) {
	return (
		<div className="mt-4 border-track-strong border-t pt-3.5 text-soft leading-[1.55]">
			<p role="status" className="font-semibold text-danger-ink">
				{texts.rules.overMaximum(kind, maximum)}
			</p>
			<QuotaHelp
				adjustableTeam={adjustableTeam}
				otherwise={texts.rules.contact}
			/>
		</div>
	)
}
