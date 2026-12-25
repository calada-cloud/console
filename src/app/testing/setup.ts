import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

vi.stubGlobal('scrollTo', vi.fn())
Element.prototype.scrollIntoView = vi.fn()
Element.prototype.hasPointerCapture = vi.fn(() => false)

document.documentElement.lang = 'fr'
document.title = 'Calada'

afterEach(() => {
	cleanup()
	sessionStorage.clear()
})
