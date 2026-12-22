// A stand-in for the server, so screen tests need no database. The app calls its usual
// functions and web addresses and gets answers from here. A test decides what happens:
// server.messages = [...], server.sendingFails = true, server.someoneWrites('Hi').
import type { Message } from '@/features/message/types/message'
import type { User } from '@/features/user/types/user'

const PEOPLE: User[] = [
  { handle: 'aurora', id: 'ada', name: 'Aurora', role: 'DX engineering' },
  { handle: 'mira', id: 'grace', name: 'Mira', role: 'AI tools' },
  { handle: 'nico', id: 'nico', name: 'Nico', role: 'Frontend' },
]

let nextId = 1

/** One message. Say only what matters to your test: aMessage({ body: 'Hi' }). */
export function aMessage(changes: Partial<Message> = {}): Message {
  const n = nextId++
  return {
    body: 'Hello',
    channelId: 'team',
    createdAt: new Date(Date.UTC(2026, 0, 5, 9, n)).toISOString(),
    id: `message-${n}`,
    parentId: null,
    reactions: [],
    replyCount: 0,
    userId: 'grace',
    userName: 'Mira',
    ...changes,
  }
}

export const server = {
  /** Who is using the app. */
  me: PEOPLE[0],
  people: PEOPLE,
  /** Every message the server has, replies included. */
  messages: [] as Message[],
  /** true: sending a message fails, as when you are offline. */
  sendingFails: false,
  /** true: adding or removing a reaction fails. */
  reactingFails: false,
  /** Every message the app asked the server to save. */
  sent: [] as { body: string; channelId: string; parentId?: string }[],
  /** Every reaction the app asked the server to switch on or off. */
  reacted: [] as { emoji: string; messageId: string }[],
  /** Every channel the app marked as read. */
  read: [] as string[],

  /** Someone else posts. The app sees it the next time it asks the server. */
  someoneWrites(body: string, changes: Partial<Message> = {}) {
    const message = aMessage({ body, ...changes })
    server.messages = [...server.messages, message]
    return message
  },

  /** Back to the start. setup.tsx calls it before every test. */
  reset() {
    nextId = 1
    server.messages = []
    server.sendingFails = false
    server.reactingFails = false
    server.sent = []
    server.reacted = []
    server.read = []
  },
}

// What the server functions (features/*/*-actions.ts) do in a screen test.
export const actions = {
  markActivityReadAction: async () => {},
  markChannelReadAction: async (channelId: string) => {
    server.read.push(channelId)
    return new Date().toISOString()
  },
  reactToMessage: async (reaction: { emoji: string; messageId: string }) => {
    if (server.reactingFails) throw new Error('You are offline')
    server.reacted.push({
      emoji: reaction.emoji,
      messageId: reaction.messageId,
    })
  },
  sendMessage: async (input: {
    body: string
    channelId: string
    parentId?: string
  }) => {
    if (server.sendingFails) throw new Error('You are offline')
    server.sent.push(input)
    const message = aMessage({
      body: input.body,
      channelId: input.channelId,
      parentId: input.parentId ?? null,
      userId: server.me.id,
      userName: server.me.name,
    })
    server.messages = [...server.messages, message]
    return { message, ok: true as const }
  },
}

// What the web addresses under /api answer.
export async function fakeFetch(input: RequestInfo | URL) {
  const url = new URL(String(input), 'http://localhost')
  const q = (url.searchParams.get('q') ?? '').toLowerCase()
  const channel = /^\/api\/channels\/([^/]+)\/messages$/.exec(url.pathname)
  const thread = /^\/api\/messages\/([^/]+)\/replies$/.exec(url.pathname)

  if (channel) {
    return Response.json(
      server.messages.filter((m) => m.channelId === channel[1] && !m.parentId),
    )
  }
  if (thread) {
    return Response.json(
      server.messages.filter((m) => m.parentId === thread[1]),
    )
  }
  if (url.pathname === '/api/users') {
    return Response.json(
      server.people.filter((p) =>
        `${p.name} ${p.handle}`.toLowerCase().includes(q),
      ),
    )
  }
  if (url.pathname === '/api/channels/unread') return Response.json({})
  throw new Error(`The fake server has no answer for ${url.pathname}`)
}
