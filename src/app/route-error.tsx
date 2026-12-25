import {
	type ErrorComponentProps,
	Link,
	useRouter,
} from '@tanstack/react-router'
import { isDomainError } from '#/shared/domain/errors'
import { button } from '#/shared/ui/button-styles'
import { Message } from '#/shared/ui/message'
import { Page } from '#/shared/ui/page'
import { texts as sharedTexts } from '#/shared/ui/texts'
import { texts } from './texts'

export function RouteError({ error }: ErrorComponentProps) {
	const router = useRouter()
	const kind = isDomainError(error) ? error.kind : 'unknown'

	if (kind === 'not-found') return <RouteNotFound />

	return (
		<Page>
			<Message {...texts.errors[kind]}>
				{kind === 'forbidden' ? (
					<HomeLink />
				) : (
					<button
						type="button"
						className={button()}
						onClick={() => router.invalidate()}
					>
						{sharedTexts.retry}
					</button>
				)}
			</Message>
		</Page>
	)
}

export function RootError(props: ErrorComponentProps) {
	return (
		<main>
			<RouteError {...props} />
		</main>
	)
}

export function RouteNotFound() {
	return (
		<Page>
			<Message {...texts.errors['not-found']}>
				<HomeLink />
			</Message>
		</Page>
	)
}

function HomeLink() {
	return (
		<Link to="/" className={button()}>
			{texts.home}
		</Link>
	)
}
