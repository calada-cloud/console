import { Skeleton } from '#/shared/ui/skeleton'

export function CatalogSkeleton() {
	return (
		<>
			<Skeleton className="h-[34px] max-w-[680px]" />
			<div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,220px),1fr))] gap-3">
				<Skeleton className="h-[204px]" />
				<Skeleton className="h-[204px]" />
				<Skeleton className="h-[204px]" />
			</div>
			<div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,290px),1fr))] gap-2.5">
				<Skeleton className="h-[72px]" />
				<Skeleton className="h-[72px]" />
				<Skeleton className="h-[72px]" />
			</div>
		</>
	)
}
