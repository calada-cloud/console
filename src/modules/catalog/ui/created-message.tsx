import { Link } from '@tanstack/react-router'
import type { ProjectId, ServiceName } from '#/shared/domain/identifiers'
import { texts } from '../texts'

interface CreatedMessageProps {
	readonly project: ProjectId
	readonly service: ServiceName
}

export function CreatedMessage({ project, service }: CreatedMessageProps) {
	return (
		<p
			role="status"
			className="mt-[18px] rounded-[10px] bg-surface p-3.5 text-[14px] leading-normal"
		>
			<strong className="font-semibold">
				{texts.configure.started(service)}
			</strong>{' '}
			{texts.configure.soonOnline}{' '}
			<Link
				ref={focusOnMount}
				to="/projects/$project"
				params={{ project: project }}
				className="font-medium text-link underline-offset-2 hover:underline"
			>
				{texts.configure.openProject}
			</Link>
		</p>
	)
}

/** The link replaces the button that had the focus. */
function focusOnMount(link: HTMLAnchorElement | null): void {
	link?.focus()
}
