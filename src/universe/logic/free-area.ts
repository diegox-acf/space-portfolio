import { layout, motion } from '../../../tokens/generated/tokens.ts'

// The part of the screen that the bar, the card and the sheet leave free while a card is open
// (data-model.md › Free area, feature 007), in px from the top left. Pure.

export interface FreeArea {
  left: number
  top: number
  right: number
  bottom: number
}

const { space, touch, breakpoint, width: widths } = layout
/** Room around it beside a card, and above a sheet. */
const EDGE = { card: space['8'] + space['2'], sheet: space['4'] }
/** Under the bar: one row beside a card, two on a phone (D-130). */
const TOP = {
  card: touch + space['8'],
  sheet: space['3'] + touch + space['2'] + touch + space['2'],
}
/** Where a sheet covers nearly everything, the view still needs some height to be worked out. */
const LEAST = space['12']

export function freeArea(
  width: number,
  height: number,
  out: FreeArea = { left: 0, top: 0, right: 0, bottom: 0 },
): FreeArea {
  if (width < breakpoint.card) {
    out.left = EDGE.sheet
    out.right = width - EDGE.sheet
    out.top = TOP.sheet
    out.bottom = height * (1 - motion.sheet.height) - (space['2'] + 2)
  } else {
    out.left = EDGE.card
    out.right = width - widths.card - space['4'] - space['8']
    out.top = TOP.card
    out.bottom = height - EDGE.card
  }
  out.top = Math.min(out.top, out.bottom - LEAST)
  return out
}
