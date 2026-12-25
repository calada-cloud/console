import { texts } from '../texts'

const navigationRows = ['a', 'b', 'c', 'd', 'e']

export function ConsoleSkeleton() {
	return (
		<main className="flex min-h-screen flex-col">
			<span role="status" className="sr-only">
				{texts.loading}
			</span>
			<div className="flex h-14 items-center gap-4 border-border border-b bg-rail px-[18px]">
				<Block className="h-6 w-20" />
				<Block className="h-6 w-24" />
				<Block className="h-6 w-24" />
				<Block className="ml-auto h-9 w-[260px] max-md:hidden" />
				<Block className="size-8 rounded-full max-md:ml-auto lg:w-36" />
			</div>
			<div className="flex flex-1">
				<div className="hidden w-[257px] flex-col gap-[17px] border-border border-r bg-rail px-5 pt-5 lg:flex">
					{navigationRows.map((row) => (
						<Block key={row} className="h-5" />
					))}
				</div>
				<div className="mx-auto w-full max-w-[1120px] flex-1 px-[clamp(16px,3vw,36px)] pt-10">
					<Block className="h-[31px] w-48" />
					<Block className="mt-2.5 h-4 w-72 max-w-full" />
				</div>
			</div>
		</main>
	)
}

function Block({ className }: { readonly className: string }) {
	return (
		<div
			className={`motion-safe:animate-pulse rounded-[8px] bg-secondary ${className}`}
		/>
	)
}
