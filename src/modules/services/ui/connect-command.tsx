import { useCopy } from '#/shared/ui/use-copy'
import type { WayIn } from '../domain/connection'
import { texts } from '../texts'

export function ConnectCommand({ way }: { readonly way: WayIn }) {
	return 'command' in way ? (
		<Command command={way.command} />
	) : (
		<p className="squircle rounded-[14px] bg-tile p-4 text-[14px] text-soft">
			{texts.connect.obstacles[way.obstacle]}
		</p>
	)
}

function Command({ command }: { readonly command: string }) {
	const { state, copy } = useCopy(command)

	return (
		<div className="flex flex-col gap-2">
			<div className="squircle flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-action px-4 py-3 text-on-action">
				<div className="flex min-w-0 flex-1 basis-64 flex-col gap-1 text-[14px]">
					<p className="text-on-action-muted">{texts.connect.title}</p>
					<code className="break-words font-mono">{command}</code>
				</div>
				<button
					type="button"
					onClick={copy}
					className="squircle min-h-9 cursor-pointer rounded-[9px] bg-action-raised px-3.5 font-medium"
				>
					<span aria-live="polite">{texts.connect[state]}</span>
				</button>
			</div>
			<p className="text-[13px] text-muted">{texts.connect.requirements}</p>
		</div>
	)
}
