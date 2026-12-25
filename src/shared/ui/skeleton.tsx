export function Skeleton({ className }: { readonly className: string }) {
	return (
		<div
			className={`motion-safe:animate-pulse rounded-[8px] bg-secondary ${className}`}
		/>
	)
}
