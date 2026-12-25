import type { ServiceName } from '#/shared/domain/identifiers'
import { useCopy } from '#/shared/ui/use-copy'
import { texts } from '../texts'

export function ConnectCommand({ service }: { readonly service: ServiceName }) {
	const command = `calada connect ${service}`
	const { state, copy } = useCopy(command)

	return (
		<div className="squircle flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-action px-4 py-3 text-on-action">
			<div className="flex min-w-0 flex-wrap items-baseline gap-x-5 gap-y-1 text-[14px]">
				<p className="text-on-action-muted">{texts.access.connect}</p>
				<code className="break-all font-mono">{command}</code>
			</div>
			<button
				type="button"
				onClick={copy}
				className="squircle min-h-9 cursor-pointer rounded-[9px] bg-action-raised px-3.5 font-medium"
			>
				<span aria-live="polite">{texts.access[state]}</span>
			</button>
		</div>
	)
}
