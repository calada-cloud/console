import type { ReactNode } from 'react'

export function Page({ children }: { readonly children: ReactNode }) {
	return (
		<div className="mx-auto w-full animate-screen-in max-w-[1120px] px-[clamp(16px,3vw,36px)] pt-10 pb-12">
			{children}
		</div>
	)
}
