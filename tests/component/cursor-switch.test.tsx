import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test } from 'vitest'
import { CURSOR_KEY, resetCursorChoice } from '../../src/plain/cursor-preference.ts'
import { CursorSwitch } from '../../src/plain/cursor-switch.tsx'

// contracts/pointer.md › The footer's switch; FR-009.
beforeEach(() => {
  localStorage.clear()
  resetCursorChoice()
})
const control = () => screen.getByRole('switch', { name: 'Ship cursor' })

test('is one labelled switch, on by default', () => {
  render(<CursorSwitch />)
  expect(control()).toBeChecked()
})

test('starts off when it was turned off before', () => {
  localStorage.setItem(CURSOR_KEY, 'off')
  render(<CursorSwitch />)
  expect(control()).not.toBeChecked()
})

test('works by keyboard, both ways', async () => {
  const user = userEvent.setup()
  render(<CursorSwitch />)
  await user.tab()
  expect(control()).toHaveFocus()
  await user.keyboard(' ')
  expect(control()).not.toBeChecked()
  expect(localStorage.getItem(CURSOR_KEY)).toBe('off')
  await user.keyboard(' ')
  expect(control()).toBeChecked()
  expect(localStorage.getItem(CURSOR_KEY)).toBeNull()
})

test('two switches stay in step (the footer and the menu)', async () => {
  const user = userEvent.setup()
  render(
    <>
      <CursorSwitch />
      <CursorSwitch />
    </>,
  )
  const [first, second] = screen.getAllByRole('switch')
  await user.click(first!)
  expect(second).not.toBeChecked()
})
