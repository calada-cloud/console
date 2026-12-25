import { Page } from '#/shared/ui/page'
import { Skeleton } from '#/shared/ui/skeleton'
import { texts } from '../texts'

export function ServicePageSkeleton() {
	return (
		<Page>
			<span role="status" className="sr-only">
				{texts.details.loading}
			</span>
			<div className="flex items-center gap-5">
				<Skeleton className="size-[72px]" />
				<div className="flex flex-col gap-2">
					<Skeleton className="h-9 w-52" />
					<Skeleton className="h-5 w-64" />
				</div>
			</div>
			<div className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-7">
				<Skeleton className="h-[86px]" />
				<Skeleton className="h-[86px]" />
				<Skeleton className="h-[86px]" />
			</div>
			<Skeleton className="h-[280px]" />
			<Skeleton className="h-[220px]" />
		</Page>
	)
}
