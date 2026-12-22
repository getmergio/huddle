import { screen, waitFor, within } from '@testing-library/react'
import { expect, test } from 'vitest'
import { aMessage, server } from './support/fakeServer'
import {
  messageBox,
  openChannel,
  openThread,
  row,
  sendButton,
} from './support/openChannel'

test('a channel shows who wrote what', async () => {
  server.messages = [
    aMessage({ body: 'The build is green' }),
    aMessage({ body: 'Shipping it', userId: 'nico', userName: 'Nico' }),
  ]
  await openChannel()
  expect(within(row('The build is green')).getByText('Mira')).toBeTruthy()
  expect(within(row('Shipping it')).getByText('Nico')).toBeTruthy()
})

test('an empty channel says so', async () => {
  await openChannel()
  expect(screen.getByText('No messages yet')).toBeTruthy()
})

test('"New" is shown above the first message you have not read', async () => {
  const old = aMessage({ body: 'You saw this' })
  server.messages = [old, aMessage({ body: 'You did not see this' })]
  await openChannel({ lastReadAt: old.createdAt })
  const page = document.body.textContent!
  expect(page.indexOf('You saw this')).toBeLessThan(page.indexOf('New'))
  expect(page.indexOf('New')).toBeLessThan(page.indexOf('You did not see this'))
  expect(server.read).toEqual(['team'])
})

test('Send posts your message and empties the box', async () => {
  const { user } = await openChannel()
  expect(sendButton().disabled).toBe(true)
  await user.type(messageBox(), 'Hello team')
  await user.click(sendButton())
  expect(messageBox().value).toBe('')
  await waitFor(() =>
    expect(within(row('Hello team')).getByText('Aurora')).toBeTruthy(),
  )
  expect(server.sent).toEqual([
    { body: 'Hello team', channelId: 'team', parentId: undefined },
  ])
})

test('a message that could not be sent says so, and can be tried again', async () => {
  server.sendingFails = true
  const { user } = await openChannel()
  await user.type(messageBox(), 'Are you there?')
  await user.click(sendButton())
  await screen.findByText('Not sent')
  server.sendingFails = false
  await user.click(
    within(row('Are you there?')).getByRole('button', { name: /retry/i }),
  )
  await waitFor(() => expect(screen.queryByText('Not sent')).toBeNull())
  expect(server.sent.map((m) => m.body)).toEqual(['Are you there?'])
})

test('a reaction counts at once', async () => {
  server.messages = [
    aMessage({
      body: 'We shipped',
      id: 'shipped',
      reactions: [{ count: 1, emoji: '🎉', reacted: false, users: ['Nico'] }],
    }),
  ]
  const { user } = await openChannel()
  await user.click(screen.getByRole('button', { name: 'Nico reacted with 🎉' }))
  await screen.findByRole('button', { name: 'Nico and You reacted with 🎉' })
  expect(server.reacted).toEqual([{ emoji: '🎉', messageId: 'shipped' }])
})

test('a reaction that could not be saved is taken back', async () => {
  server.reactingFails = true
  server.messages = [
    aMessage({
      reactions: [{ count: 1, emoji: '🎉', reacted: false, users: ['Nico'] }],
    }),
  ]
  const { user } = await openChannel()
  await user.click(screen.getByRole('button', { name: 'Nico reacted with 🎉' }))
  await screen.findByText('Could not update reaction. Try again.')
  expect(
    screen.getByRole('button', { name: 'Nico reacted with 🎉' }),
  ).toBeTruthy()
})

test('new messages from other people appear', async () => {
  const { checkForNews } = await openChannel()
  server.someoneWrites('Anyone here?')
  await checkForNews()
  expect(await screen.findByText('Anyone here?')).toBeTruthy()
})

test('**bold** is shown as bold', async () => {
  server.messages = [aMessage({ body: 'This is **important**' })]
  await openChannel()
  expect(screen.getByText('important').tagName).toBe('STRONG')
})

test('a thread shows its message and replies, and Send adds a reply', async () => {
  server.messages = [
    aMessage({ body: 'Lunch?', id: 'lunch', replyCount: 1 }),
    aMessage({ body: 'Yes please', parentId: 'lunch' }),
  ]
  const { user } = await openThread('lunch')
  expect(screen.getByText('Lunch?')).toBeTruthy()
  expect(screen.getByText('Yes please')).toBeTruthy()
  expect(screen.getByText('1 reply')).toBeTruthy()
  await user.type(messageBox(), 'Me too')
  await user.click(sendButton())
  await screen.findByText('2 replies')
  expect(server.sent).toEqual([
    { body: 'Me too', channelId: 'team', parentId: 'lunch' },
  ])
})
