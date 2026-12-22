import path from 'node:path'
import { defineConfig } from 'vitest/config'

// *.test.tsx files, in a pretend browser (jsdom). tests/screens uses a fake server;
// tests/app uses the app's real server code with a database in memory.
// The *.spec.ts files next to them are the project's own Playwright tests.
export default defineConfig({
  esbuild: { jsx: 'automatic' },
  resolve: { alias: { '@': path.resolve(import.meta.dirname) } },
  test: {
    environment: 'jsdom',
    hookTimeout: 60_000,
    include: ['tests/**/*.test.tsx'],
    setupFiles: ['tests/screens/support/setup.tsx'],
    testTimeout: 60_000,
  },
})
