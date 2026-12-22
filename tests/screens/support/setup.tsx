// Runs before every test: a clean page and a clean fake server.
import { cleanup } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, vi } from 'vitest'
import { fakeFetch, server } from './fakeServer'

// ViewTransition (animations between screens) comes with Next.js, not with React itself.
vi.mock('react', async (original) => ({
  ...(await original<object>()),
  ViewTransition: ({ children }: { children: ReactNode }) => children,
}))

// The real versions of these run on the server, so the fake server answers instead.
vi.mock(
  '@/features/message/message-actions',
  async () => (await import('./fakeServer')).actions,
)
vi.mock(
  '@/features/channel/channel-actions',
  async () => (await import('./fakeServer')).actions,
)
vi.mock(
  '@/features/workspace/workspace-actions',
  async () => (await import('./fakeServer')).actions,
)

// There are no pages in a screen test, only the part of the screen being tested.
vi.mock('next/navigation', () => ({
  useParams: () => ({}),
  usePathname: () => window.location.pathname,
  useRouter: () => ({
    back() {},
    prefetch() {},
    push() {},
    refresh() {},
    replace() {},
  }),
  useSearchParams: () => new URLSearchParams(window.location.search),
}))

class NothingToSee {
  disconnect() {}
  observe() {}
  unobserve() {}
}

beforeEach(() => {
  server.reset()
  window.history.replaceState(null, '', '/channel/team')
  vi.stubGlobal('fetch', fakeFetch)
  // jsdom (the pretend browser) has no layout, so it can't scroll or see what is visible.
  Element.prototype.scrollIntoView = () => {}
  Element.prototype.scrollTo = () => {}
  vi.stubGlobal('IntersectionObserver', NothingToSee)
  vi.stubGlobal('ResizeObserver', NothingToSee)
})

afterEach(() => {
  cleanup() // take the app off the page
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})
