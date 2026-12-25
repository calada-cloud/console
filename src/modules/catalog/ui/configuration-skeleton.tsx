import { Page } from '#/shared/ui/page'
import { Skeleton } from '#/shared/ui/skeleton'
import { texts } from '../texts'

export function ConfigurationSkeleton() {
	return (
		<Page>
			<span role="status" className="sr-only">
				{texts.configure.loading}
			</span>
			<div className="mt-9 flex items-center gap-5">
				<Skeleton className="size-[72px]" />
				<Skeleton className="h-10 w-60" />
			</div>
			<div className="flex flex-wrap items-start gap-10">
				<div className="flex min-w-0 flex-[1_1_420px] flex-col gap-6">
					<Skeleton className="h-[68px]" />
					<Skeleton className="h-[112px]" />
					<Skeleton className="h-[68px]" />
				</div>
				<Skeleton className="h-[288px] min-w-0 flex-[1_1_320px]" />
			</div>
		</Page>
	)
}
