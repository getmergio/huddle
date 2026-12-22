import path from 'node:path'
import { defineConfig } from 'vitest/config'

// Screen tests: *.test.tsx files, in a pretend browser (jsdom). No server or database.
// The *.spec.ts files next to them are the project's own Playwright tests.
export default defineConfig({
  esbuild: { jsx: 'automatic' },
  resolve: { alias: { '@': path.resolve(import.meta.dirname) } },
  test: {
    environment: 'jsdom',
    hookTimeout: 30_000,
    include: ['tests/**/*.test.tsx'],
    setupFiles: ['tests/screens/support/setup.tsx'],
    testTimeout: 30_000,
  },
})
