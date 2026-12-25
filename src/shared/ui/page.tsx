import { cva, type VariantProps } from 'class-variance-authority'
import type { ReactNode } from 'react'

const page = cva('mx-auto flex w-full animate-screen-in flex-col pt-10 pb-12', {
	variants: {
		density: {
			comfortable: 'max-w-[1120px] gap-9 px-[clamp(16px,3vw,36px)]',
			dense: 'max-w-[1180px] gap-3 px-[clamp(16px,3vw,36px)]',
			wide: 'max-w-[1600px] gap-3 px-[clamp(16px,2vw,24px)]',
		},
	},
	defaultVariants: { density: 'comfortable' },
})

interface PageProps extends VariantProps<typeof page> {
	readonly children: ReactNode
}

export function Page({ density, children }: PageProps) {
	return <div className={page({ density })}>{children}</div>
}
