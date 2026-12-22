import 'server-only'

import { addMessage, parseMentions } from '@/features/message/message-queries'
import { getUsers } from '@/features/user/user-queries'

const BOT_REPLY =
  "Thanks for the mention! I'm a demo bot, so this is all I can say."

export async function replyAsBotIfMentioned({
  authorId,
  body,
  channelId,
  messageId,
  parentId,
}: {
  authorId: string
  body: string
  channelId: string
  messageId: string
  parentId?: string
}): Promise<string | null> {
  if (authorId === 'bot') return null
  const users = await getUsers()
  if (!parseMentions(body, users).includes('bot')) return null

  const threadParent = parentId ?? messageId

  await addMessage({
    body: BOT_REPLY,
    channelId,
    parentId: threadParent,
    userId: 'bot',
  })

  return threadParent
}
