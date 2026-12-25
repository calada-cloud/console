import { useEffect, useState } from 'react'

const copiedTime = 2_000

/** The state goes back to « copy » after a while, so that one can start again. */
export function useCopy(text: string) {
	const [state, setState] = useState<'copy' | 'copied' | 'copyFailed'>('copy')

	useEffect(() => {
		if (state === 'copy') return
		const timer = setTimeout(() => setState('copy'), copiedTime)
		return () => clearTimeout(timer)
	}, [state])

	const copy = () =>
		navigator.clipboard.writeText(text).then(
			() => setState('copied'),
			() => setState('copyFailed'),
		)
	return { state, copy }
}
