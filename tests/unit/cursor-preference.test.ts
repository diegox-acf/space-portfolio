// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import {
  chooseCursor,
  CURSOR_KEY,
  cursorOn,
  onCursorChoice,
  resetCursorChoice,
} from '../../src/plain/cursor-preference.ts'

// data-model.md › Cursor choice; FR-011.
beforeEach(() => {
  localStorage.clear()
  resetCursorChoice()
})
afterEach(() => vi.restoreAllMocks())

test('without a key it is on', () => expect(cursorOn()).toBe(true))

test.each(['', 'on', 'OFF', '0', '{"off":true}'])('anything but `off` reads as on: %j', (value) => {
  localStorage.setItem(CURSOR_KEY, value)
  expect(cursorOn()).toBe(true)
})

test('off is kept for the next visit, and turning it on removes the key', () => {
  chooseCursor(false)
  expect(localStorage.getItem('sp:cursor')).toBe('off')
  resetCursorChoice()
  expect(cursorOn()).toBe(false)
  chooseCursor(true)
  expect(localStorage.getItem('sp:cursor')).toBeNull()
  expect(cursorOn()).toBe(true)
})

test('with storage blocked the choice lasts for the visit', () => {
  vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
    throw new DOMException('blocked', 'SecurityError')
  })
  expect(cursorOn()).toBe(true)
  chooseCursor(false)
  expect(cursorOn()).toBe(false)
})

test('every listener hears a change, until it stops listening', () => {
  const heard = vi.fn()
  const stop = onCursorChoice(heard)
  chooseCursor(false)
  stop()
  chooseCursor(true)
  expect(heard).toHaveBeenCalledOnce()
})
