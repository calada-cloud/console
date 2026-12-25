import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
	plugins: [
		tanstackRouter({ target: 'react', autoCodeSplitting: true }),
		react(),
		tailwindcss(),
	],
	resolve: { tsconfigPaths: true },
	test: {
		environment: 'jsdom',
		testTimeout: 15_000,
		env: { TZ: 'Europe/Paris' },
		setupFiles: ['src/app/testing/setup.ts'],
	},
})
