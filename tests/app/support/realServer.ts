// The app's real server code with an empty database in memory: no fake answers.
// Use it when a change reaches the server. A test can click a button as Aurora, then look
// at what was saved, or at what Mira sees. For the screen alone, tests/screens is simpler.
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach, vi } from 'vitest'
import { PrismaClient } from '@/generated/prisma/client'

// setup.tsx puts the fake server in place of these. Here we want the real ones.
vi.unmock('@/features/message/message-actions')
vi.unmock('@/features/channel/channel-actions')
vi.unmock('@/features/workspace/workspace-actions')

const now = vi.hoisted(() => ({
  afterwards: [] as Promise<unknown>[],
  refreshed: [] as string[],
  userId: 'ada',
}))

// Next.js itself isn't running, so these stand in for the parts of it the server code uses.
vi.mock('server-only', () => ({}))
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) =>
      name === 'message-demo-user' ? { name, value: now.userId } : undefined,
    has: () => false,
    set() {},
  }),
}))
vi.mock('next/cache', () => ({
  cacheLife() {},
  cacheTag() {},
  revalidateTag: (tag: string) => now.refreshed.push(tag),
  updateTag: (tag: string) => now.refreshed.push(tag),
}))
vi.mock('next/server', () => ({
  after: (work: () => Promise<unknown>) => now.afterwards.push(work()),
}))

const TABLES = readFileSync(
  path.join(import.meta.dirname, 'tables.sql'),
  'utf8',
)

/** The database. For example: await db.message.count() */
export let db: PrismaClient

/** The cache tags the server refreshed, in order. In the real app, a page that uses a tag
 * keeps showing old data until that tag is refreshed. */
export const refreshedTags = () => [...now.refreshed]

/** From now on, the person using the app: 'ada' (Aurora), 'grace' (Mira) or 'nico' (Nico). */
export function signInAs(userId: string) {
  now.userId = userId
}

let minute = 0

/** Saves one message in #team. Say only what matters to your test. */
export async function saveMessage({
  body = 'Hello',
  from = 'grace',
  id = `message-${minute + 1}`,
  reactions = {},
  replyTo,
}: {
  body?: string
  from?: string
  id?: string
  /** Who reacted with what, in order: { '🎉': ['nico', 'ada'] } */
  reactions?: Record<string, string[]>
  replyTo?: string
} = {}) {
  minute += 1
  await db.message.create({
    data: {
      body,
      channelId: 'team',
      createdAt: new Date(Date.now() - 60 * 60_000 + minute * 60_000),
      id,
      parentId: replyTo ?? null,
      userId: from,
    },
  })
  for (const [emoji, people] of Object.entries(reactions)) {
    for (const userId of people) {
      await db.reaction.create({ data: { emoji, messageId: id, userId } })
    }
  }
  return id
}

// What the web addresses under /api answer: the app's own route files (app/api/**/route.ts).
type RouteFile = Record<
  string,
  (
    request: Request,
    context: { params: Promise<Record<string, string>> },
  ) => Promise<Response>
>
// import.meta.glob finds every file with a name like this.
const ROUTES: Record<string, () => Promise<RouteFile>> = import.meta.glob(
  '/app/api/**/route.ts',
)

async function realFetch(input: RequestInfo | URL, init?: RequestInit) {
  const url = new URL(String(input), 'http://localhost')
  const asked = url.pathname.split('/')
  // Exact names first: /api/channels/unread is not a channel called "unread".
  const files = Object.keys(ROUTES).sort(
    (a, b) => a.split('[').length - b.split('[').length,
  )
  for (const file of files) {
    const parts = file.replace('/app', '').replace('/route.ts', '').split('/')
    const fits =
      parts.length === asked.length &&
      parts.every((part, i) => part.startsWith('[') || part === asked[i])
    if (!fits) continue
    const params = Object.fromEntries(
      parts.flatMap((part, i) =>
        part.startsWith('[') ? [[part.slice(1, -1), asked[i]]] : [],
      ),
    )
    const handler = (await ROUTES[file]())[init?.method ?? 'GET']
    if (!handler) return new Response(null, { status: 405 })
    return handler(new Request(url, init), { params: Promise.resolve(params) })
  }
  return new Response(null, { status: 404 })
}

beforeEach(async () => {
  minute = 0
  now.userId = 'ada'
  now.refreshed.length = 0
  db = new PrismaClient({
    adapter: new PrismaBetterSqlite3({ url: ':memory:' }),
  })
  // lib/prisma-client.ts uses this database when there is one. It is read again for every
  // test, so a test never sees another test's messages.
  ;(globalThis as { prisma?: PrismaClient }).prisma = db
  vi.resetModules()

  const tables = TABLES.replace(/^--.*$/gm, '')
  for (const statement of tables.split(';')) {
    if (statement.trim()) await db.$executeRawUnsafe(statement)
  }
  await db.user.createMany({
    data: [
      { handle: 'aurora', id: 'ada', name: 'Aurora', role: 'DX engineering' },
      { handle: 'mira', id: 'grace', name: 'Mira', role: 'AI tools' },
      { handle: 'nico', id: 'nico', name: 'Nico', role: 'Frontend' },
      { handle: 'huddlebot', id: 'bot', name: 'Huddle Bot', role: 'Bot' },
    ],
  })
  await db.channel.create({
    data: {
      description: '',
      handoff: '',
      id: 'team',
      members: {
        create: ['ada', 'grace', 'nico', 'bot'].map((userId) => ({ userId })),
      },
      name: 'team',
      status: '',
    },
  })
  vi.stubGlobal('fetch', realFetch)
})

afterEach(async () => {
  cleanup() // take the app off the page before its database goes
  await Promise.all(now.afterwards.splice(0)) // let the bot finish its answer
  await db.$disconnect()
  delete (globalThis as { prisma?: PrismaClient }).prisma
})
