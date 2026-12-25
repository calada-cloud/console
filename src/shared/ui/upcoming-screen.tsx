import { Page } from './page'

export function UpcomingScreen({ title }: { readonly title: string }) {
	return (
		<Page>
			<h1 className="text-page-title">{title}</h1>
			<p className="mt-1.5 text-[14px] text-muted">
				Cet écran est en construction.
			</p>
		</Page>
	)
}
