// Finds the things every screen test needs.
import { screen } from '@testing-library/react'

export const messageBox = () =>
  screen.getByLabelText<HTMLTextAreaElement>('Message')
export const sendButton = () =>
  screen.getByRole<HTMLButtonElement>('button', { name: 'Send' })
/** The row of the message with this text. */
export const row = (text: string) => screen.getByText(text).closest('article')!
