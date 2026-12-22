// Shortcuts for screen tests: open a channel or a thread and use it like a person.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { type ReactNode, Suspense } from 'react'
import { BoundaryProvider } from '@/components/internal/boundary'
import { Toaster } from '@/components/ui/toaster'
import { MessageComposer } from '@/features/message/components/message-composer'
import { MessageList } from '@/features/message/components/message-list'
import {
  ThreadBody,
  ThreadPanel,
} from '@/features/message/components/thread-panel'
import { server } from './fakeServer'

/** Puts any part of the app on the page, with the wrappers it needs. */
export async function show(screenPart: ReactNode) {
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
    checkForNews: () => act(() => queryClient.refetchQueries()),
  }
}

/** Opens the #team channel. `lastReadAt` is when you last looked at it. */
export async function openChannel({
  lastReadAt = null,
}: { lastReadAt?: string | null } = {}) {
  const opened = await show(
    <>
      <MessageList
        channelId="team"
        currentUserId={server.me.id}
        lastReadAt={lastReadAt}
      />
      <MessageComposer channelId="team" />
    </>,
  )
  await screen.findByRole('region', { name: 'Messages' })
  return opened
}

/** Opens the thread under one message in #team. */
export async function openThread(messageId: string) {
  window.history.replaceState(null, '', `/channel/team/thread/${messageId}`)
  const opened = await show(
    <ThreadPanel subtitle={null}>
      <ThreadBody channelId="team" messageId={messageId} />
    </ThreadPanel>,
  )
  await screen.findByRole('complementary', { name: 'Thread' })
  return opened
}

export const messageBox = () =>
  screen.getByLabelText<HTMLTextAreaElement>('Message')
export const sendButton = () =>
  screen.getByRole<HTMLButtonElement>('button', { name: 'Send' })
/** The row of the message with this text. */
export const row = (text: string) => screen.getByText(text).closest('article')!
