export function Gauge({ share }: { readonly share: number }) {
	return (
		<div aria-hidden className="h-1.5 overflow-hidden rounded-[3px] bg-track">
			<div
				className="h-full bg-foreground"
				style={{ width: `${share * 100}%` }}
			/>
		</div>
	)
}
