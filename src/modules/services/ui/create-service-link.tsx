import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import type { ProjectId } from '#/shared/domain/identifiers'
import { button } from '#/shared/ui/button-styles'
import { texts } from '../texts'

export function CreateServiceLink({
	project,
}: {
	readonly project: ProjectId
}) {
	return (
		<Link
			to="/projects/$project/create"
			params={{ project: project }}
			className={button({ size: 'large' })}
		>
			<Plus size={16} aria-hidden />
			{texts.create}
		</Link>
	)
}
