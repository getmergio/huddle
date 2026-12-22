import { cleanup, screen, waitFor, within } from '@testing-library/react'
import { expect, test } from 'vitest'
import { messageBox, row, sendButton } from '../screens/support/find'
import { openChannel, openThread } from './support/openApp'
import { db, refreshedTags, saveMessage, signInAs } from './support/realServer'

test('a message you send is saved, and the others see it', async () => {
  const { user } = await openChannel()
  await user.type(messageBox(), 'Hello team')
  await user.click(sendButton())
  await waitFor(async () => expect(await db.message.count()).toBe(1))
  expect(refreshedTags()).toContain('messages:team')

  cleanup() // Aurora closes the app, and Mira opens it
  signInAs('grace')
  await openChannel()
  expect(within(row('Hello team')).getByText('Aurora')).toBeTruthy()
})

test('writing @mira tells Mira', async () => {
  const { user } = await openChannel()
  // Paste it: user.type is so fast that it loses letters while the list of names opens.
  await user.click(messageBox())
  await user.paste('Can you look, @mira?')
  await user.click(sendButton())
  await waitFor(async () =>
    expect(await db.mention.findMany()).toMatchObject([{ userId: 'grace' }]),
  )
})

test('a reply is saved in its thread', async () => {
  const lunch = await saveMessage({ body: 'Lunch?' })
  const { user } = await openThread(lunch)
  await user.type(messageBox(), 'Yes please')
  await user.click(sendButton())
  await screen.findByText('1 reply')
  await waitFor(async () =>
    expect(await db.message.count({ where: { parentId: lunch } })).toBe(1),
  )
})
