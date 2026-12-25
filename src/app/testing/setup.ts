import '@testing-library/jest-dom/vitest'
import { cleanup, configure } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

configure({ asyncUtilTimeout: 5_000 })

vi.stubGlobal('scrollTo', vi.fn())
vi.stubGlobal(
	'ResizeObserver',
	class {
		observe() {}
		unobserve() {}
		disconnect() {}
	},
)
Element.prototype.scrollIntoView = vi.fn()
Element.prototype.hasPointerCapture = vi.fn(() => false)

document.documentElement.lang = 'fr'
document.title = 'Calada'

afterEach(() => {
	cleanup()
	sessionStorage.clear()
})
