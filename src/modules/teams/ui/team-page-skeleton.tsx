import { Page } from '#/shared/ui/page'
import { Skeleton } from '#/shared/ui/skeleton'
import { texts } from '../texts'

export function TeamPageSkeleton() {
	return (
		<Page>
			<span role="status" className="sr-only">
				{texts.loading}
			</span>
			<div>
				<Skeleton className="h-[37px] w-52" />
				<Skeleton className="mt-2.5 h-4 w-80 max-w-full" />
			</div>
			<Skeleton className="h-[164px]" />
			<Skeleton className="h-[260px]" />
			<Skeleton className="h-[240px]" />
		</Page>
	)
}
