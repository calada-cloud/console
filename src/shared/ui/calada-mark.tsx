export function CaladaMark() {
	return (
		<picture>
			<source
				media="(prefers-color-scheme: dark)"
				srcSet="/calada-mark-light.svg"
			/>
			<img src="/calada-mark.svg" alt="" width={24} height={24} />
		</picture>
	)
}
