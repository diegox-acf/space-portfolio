import { expect, test } from 'vitest'
import { covered } from '../../src/universe/system/card/use-keyboard.ts'

// Feature 006, void-dom.md › The field: how far the sheet moves up for a phone's keyboard.
test('what a keyboard covers; not a browser bar, not a pinch', () => {
  const page = 740
  expect(covered(page, { height: 740, offsetTop: 0, scale: 1 })).toBe(0)
  expect(covered(page, { height: 684, offsetTop: 0, scale: 1 })).toBe(0)
  expect(covered(page, { height: 440, offsetTop: 0, scale: 1 })).toBe(300)
  // An iPhone moves the visible part down to the field.
  expect(covered(page, { height: 440, offsetTop: 120, scale: 1 })).toBe(180)
  expect(covered(page, { height: 370, offsetTop: 0, scale: 2 })).toBe(0)
})
