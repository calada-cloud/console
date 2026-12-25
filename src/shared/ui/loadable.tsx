import type { ReactNode } from 'react'
import { button } from './button-styles'
import { texts } from './texts'

export interface Loading<Data> {
	readonly data: Data | undefined
	readonly isError: boolean
	readonly isFetching: boolean
	readonly refetch: () => unknown
}

/** One source out of several, for what needs them all. */
export function gather<Data>(
	sources: readonly Loading<unknown>[],
	data: Data | undefined,
): Loading<Data> {
	const failed = sources.filter(({ isError }) => isError)
	return {
		data,
		isError: failed.length > 0,
		isFetching: failed.some(({ isFetching }) => isFetching),
		refetch: () => {
			for (const { refetch } of failed) refetch()
		},
	}
}

interface LoadableProps<Data> {
	readonly source: Loading<Data>
	readonly texts: { readonly loading: string; readonly failed: string }
	readonly skeleton: ReactNode
	readonly children: (data: Data) => ReactNode
}

export function Loadable<Data>({
	source,
	texts: { loading, failed },
	skeleton,
	children,
}: LoadableProps<Data>) {
	if (source.data !== undefined) return children(source.data)

	if (source.isError && !source.isFetching)
		return (
			<div role="alert" className="flex flex-wrap items-center gap-4">
				<p className="text-[14px] text-danger-ink">{failed}</p>
				<button
					type="button"
					className={button({ intent: 'secondary' })}
					onClick={() => source.refetch()}
				>
					{texts.retry}
				</button>
			</div>
		)

	return (
		<>
			<span role="status" className="sr-only">
				{loading}
			</span>
			{skeleton}
		</>
	)
}
