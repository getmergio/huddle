// Opens a channel or a thread the way the app does: the server part reads the database and
// gives the screen its data. Import realServer in your test too, and save messages first.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { type ReactNode, Suspense } from 'react'
import './realServer'

// The app's files are imported when a test runs, not at the top of this file, so that every
// test gets its own copy that talks to its own database.
async function show(screenPart: ReactNode) {
  const { BoundaryProvider } = await import('@/components/internal/boundary')
  const { Toaster } = await import('@/components/ui/toaster')
  const user = userEvent.setup()
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  await act(async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <BoundaryProvider>
          <Suspense fallback={<p>Loading</p>}>{screenPart}</Suspense>
          <Toaster />
        </BoundaryProvider>
      </QueryClientProvider>,
    )
  })
  return {
    user,
    /** Asks the server for news now, instead of waiting for the app's next check. */
    checkForNews: () =>
      act(async () => {
        await queryClient.refetchQueries()
        await new Promise((shown) => setTimeout(shown, 50))
      }),
  }
}

/** Opens the #team channel as the person who is signed in. */
export async function openChannel() {
  window.history.replaceState(null, '', '/channel/team')
  const { MessageThread } =
    await import('@/features/message/components/message-thread')
  const { MessageComposer } =
    await import('@/features/message/components/message-composer')
  const opened = await show(
    <>
      {await MessageThread({ channelId: 'team' })}
      <MessageComposer />
    </>,
  )
  await screen.findByRole('region', { name: 'Messages' })
  return opened
}

/** Opens the thread under one message in #team as the person who is signed in. */
export async function openThread(messageId: string) {
  window.history.replaceState(null, '', `/channel/team/thread/${messageId}`)
  const { Thread } = await import('@/features/message/components/thread')
  const { ThreadPanel } =
    await import('@/features/message/components/thread-panel')
  const opened = await show(
    <ThreadPanel subtitle={null}>
      {await Thread({ channelId: 'team', messageId })}
    </ThreadPanel>,
  )
  await screen.findByRole('complementary', { name: 'Thread' })
  return opened
}
