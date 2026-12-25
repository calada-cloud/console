import { Skeleton } from '#/shared/ui/skeleton'

const lines = Array.from({ length: 14 }, (_, line) => line)

export function EntriesSkeleton() {
	return (
		<div>
			<div className="h-[34px] border-border border-b bg-rail" />
			{lines.map((line) => (
				<div
					key={line}
					className="flex h-[31px] items-center border-hairline border-b px-3"
				>
					<Skeleton className="h-3 w-full" />
				</div>
			))}
		</div>
	)
}
