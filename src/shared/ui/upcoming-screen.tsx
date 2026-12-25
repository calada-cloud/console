import { Page } from './page'

export function UpcomingScreen({ title }: { readonly title: string }) {
	return (
		<Page>
			<h1 className="font-semibold text-[28px] leading-[1.1] tracking-[-0.04em]">
				{title}
			</h1>
			<p className="mt-1.5 text-[14px] text-muted">
				Cet écran est en construction.
			</p>
		</Page>
	)
}
