import type { CDPSession, Page } from '@playwright/test'
import { motion } from '../../../tokens/generated/tokens.ts'

// Real touch events through Chromium's DevTools Protocol (feature 003 research R10): Playwright's
// touchscreen only taps, and flying needs a held, moving finger on the joystick and a second finger for Boost.

export type Point = { x: number; y: number; id?: number }

export interface Touch {
  /** Fingers down at these points (ids default to their order). */
  start: (points: Point[]) => Promise<void>
  /** The fingers that are down move to these points. */
  move: (points: Point[]) => Promise<void>
  /** Every finger lifts. */
  end: () => Promise<void>
  /** A quick tap: down and up at once, without moving. */
  tap: (point: Point) => Promise<void>
  session: CDPSession
}

/** A point on the joystick, as shares of the knob's reach from its middle: 0, -1 is fully up. */
export async function knob(page: Page, x: number, y: number): Promise<Point> {
  const box = (await page.locator('.joystick').boundingBox())!
  return {
    x: box.x + box.width / 2 + x * motion.knob.reach,
    y: box.y + box.height / 2 + y * motion.knob.reach,
  }
}

const points = (list: Point[]) =>
  list.map((p, i) => ({ x: p.x, y: p.y, id: p.id ?? i, radiusX: 4, radiusY: 4, force: 1 }))

export async function createTouch(page: Page): Promise<Touch> {
  const session = await page.context().newCDPSession(page)
  const send = async (type: 'touchStart' | 'touchMove' | 'touchEnd', list: Point[]) => {
    await session.send('Input.dispatchTouchEvent', { type, touchPoints: points(list) })
  }
  return {
    start: (list) => send('touchStart', list),
    move: (list) => send('touchMove', list),
    end: () => send('touchEnd', []),
    tap: async (point) => {
      await send('touchStart', [point])
      await send('touchEnd', [])
    },
    session,
  }
}
