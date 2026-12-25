import type { User } from '../domain/session'

export function Account({ user }: { readonly user: User }) {
	return (
		<span className="flex items-center gap-2.5 text-left">
			<span
				aria-hidden
				className="flex size-8 flex-none items-center justify-center rounded-full bg-secondary font-semibold text-[12px]"
			>
				{initials(user.name)}
			</span>
			<span className="min-w-0">
				<span className="block font-semibold text-[13px]">{user.name}</span>
				<span className="block text-[12px] text-muted">{user.title}</span>
			</span>
		</span>
	)
}

function initials(name: string): string {
	return name
		.split(' ')
		.map((word) => word.charAt(0))
		.join('')
}
