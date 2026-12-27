import { describe, expect, test } from 'vitest'
import { freeArea } from '../../src/universe/logic/free-area.ts'
import { layout, motion } from '../../tokens/generated/tokens.ts'

// data-model.md › Free area (feature 007): the part of the screen the bar, the card and the sheet leave.
describe('the free part of the screen while a card is open', () => {
  test('beside the card on a laptop', () => {
    const free = freeArea(1280, 800)
    expect(free.right).toBe(1280 - layout.width.card - layout.space['4'] - 32)
    expect(free).toMatchObject({ left: 40, bottom: 760 })
    expect(free.top).toBeGreaterThanOrEqual(layout.touch + 32)
  })

  test('above the sheet on a phone, under the bar’s two rows', () => {
    const phone = freeArea(390, 844)
    expect(phone).toMatchObject({ left: 16, right: 374 })
    expect(phone.bottom).toBeCloseTo(844 * (1 - motion.sheet.height) - 10, 6)
    const rows = layout.space['3'] + 2 * layout.touch + layout.space['2']
    for (const width of [320, 390, 639])
      expect(freeArea(width, 844).top).toBe(rows + layout.space['2'])
  })

  test('the card starts at the breakpoint', () => {
    const at = layout.breakpoint.card
    expect(freeArea(at - 1, 900).left).toBe(16)
    expect(freeArea(at, 900).left).toBe(40)
  })

  test('never lower than 48 px, whatever the sheet covers', () => {
    for (const height of [240, 320, 400, 568]) {
      const free = freeArea(320, height)
      expect(free.bottom - free.top).toBeGreaterThanOrEqual(48 - 1e-9)
    }
  })
})
