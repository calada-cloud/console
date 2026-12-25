import { texts } from '../texts'

const navigationRows = ['a', 'b', 'c', 'd', 'e']

export function ConsoleSkeleton() {
	return (
		<main className="min-h-screen lg:flex">
			<span role="status" className="sr-only">
				{texts.loading}
			</span>
			<div className="h-14 border-border border-b bg-rail lg:h-auto lg:w-[257px] lg:border-r lg:border-b-0">
				<div className="hidden flex-col gap-3.5 px-3 pt-4 lg:flex">
					<Block className="ml-1.5 h-6 w-24" />
					<Block className="h-[46px]" />
					{navigationRows.map((row) => (
						<Block key={row} className="h-5" />
					))}
				</div>
			</div>
			<div className="mx-auto w-full max-w-[1120px] flex-1 px-[clamp(16px,3vw,36px)] pt-10">
				<Block className="h-[31px] w-48" />
				<Block className="mt-2.5 h-4 w-72 max-w-full" />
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
