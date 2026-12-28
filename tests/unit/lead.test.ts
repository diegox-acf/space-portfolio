import { describe, expect, test } from 'vitest'
import type { CameraView } from '../../src/state/journey-storage.ts'
import { createLead, sizeLead, stepLead, type Lead } from '../../src/universe/logic/lead.ts'
import { shipPose } from '../../src/universe/logic/ship-pose.ts'
import { createWarp, skipWarp, stepWarp } from '../../src/universe/logic/warp.ts'
import { motion } from '../../tokens/generated/tokens.ts'

// Feature 008, data-model.md › Lead; D-132, D-135.
const L = motion.lead
const [W, H] = [1280, 800]
const VIEWS: CameraView[] = ['top', 'chase', 'high']
const CORNERS = [
  [10, 10],
  [W - 10, 10],
  [10, H - 10],
  [W - 10, H - 10],
] as const
/** Almost straight down from above, as on 2026-12-27. */
const HEADING = Math.PI - 0.07
const REST = motion.cursor.rest
const LAUNCH = { x: 210, y: 545, angle: REST }

const apart = (a: number, b: number) => Math.abs(((((a - b) % 360) + 540) % 360) - 180)
const look = ({ x, y, angle, long, wide }: Lead) => ({ x, y, angle, long, wide })
type Seen = ReturnType<typeof look>

/** Plays the whole run in `steps`; the solar system reports its heading at `known` of it. */
function play(
  from: { x: number; y: number; angle: number },
  view: CameraView,
  { steps = 500, known = 0.15 }: { steps?: number; known?: number } = {},
) {
  const run = createWarp('out', false)
  const lead = createLead(from, view, W, H)
  const seen: Seen[] = [look(lead)]
  for (let i = 1; i <= steps; i++) {
    stepWarp(run, run.runMs / steps, false)
    stepLead(lead, run, i / steps >= known ? HEADING : null)
    seen.push(look(lead))
  }
  return { run, lead, seen }
}

function expectSmooth(seen: readonly Seen[]) {
  for (const [i, now] of seen.entries()) {
    const before = seen[i - 1]
    if (!before) continue
    expect(Math.hypot(now.x - before.x, now.y - before.y), `place at ${i}`).toBeLessThan(12)
    expect(apart(now.angle, before.angle), `angle at ${i}`).toBeLessThan(4)
    expect(Math.abs(now.long - before.long), `length at ${i}`).toBeLessThan(0.05)
    expect(Math.abs(now.wide - before.wide), `width at ${i}`).toBeLessThan(0.05)
  }
}

function expectShip(lead: Lead, view: CameraView, heading = HEADING, width = W, height = H) {
  const ship = shipPose(view, heading, width, height)
  expect(Math.hypot(lead.x - ship.x, lead.y - ship.y)).toBeLessThan(0.01)
  expect(apart(lead.angle, ship.angle)).toBeLessThan(0.01)
  expect(lead.long * 33).toBeCloseTo(ship.length, 4)
  expect(lead.wide * 30).toBeCloseTo(ship.span, 4)
}

describe('the way to the ship', () => {
  test('starts as the pointer: its place, its angle and its size', () => {
    const lead = createLead(LAUNCH, 'chase', W, H)
    expect(look(lead)).toEqual({ ...LAUNCH, long: 1, wide: 1 })
    expect(lead.flame).toBe(0)
  })

  test.each(VIEWS.flatMap((view) => CORNERS.map((corner) => [view, ...corner] as const)))(
    '%s from %i, %i: no jump, and it ends as the ship',
    (view, x, y) => {
      const { lead, seen } = play({ x, y, angle: REST }, view)
      expectSmooth(seen)
      expectShip(lead, view)
    },
  )

  test('leaves along its nose, and is near its place before the half', () => {
    const { seen } = play(LAUNCH, 'chase')
    const soon = seen[5]!
    const way = (Math.atan2(soon.y - LAUNCH.y, soon.x - LAUNCH.x) * 180) / Math.PI
    expect(apart(way, REST)).toBeLessThan(15)
    const end = shipPose('chase', 0, W, H)
    const half = seen[250]!
    expect(Math.abs(half.x - end.x)).toBeLessThan(1)
    expect(half.y).toBeCloseTo(end.y + H * L.rise.height, 0)
  })

  test('from above it faces up until the last quarter, then turns around its middle', () => {
    const { seen } = play(LAUNCH, 'top')
    for (let i = 260; i <= 500 * L.turn; i++) expect(apart(seen[i]!.angle, -90)).toBeLessThan(0.5)
    const middle = ({ x, y, angle, long }: Seen) => {
      const a = (angle * Math.PI) / 180
      return { x: x - Math.cos(a) * 16.5 * long, y: y - Math.sin(a) * 16.5 * long }
    }
    const end = middle(seen[500]!)
    for (let i = 380; i <= 500; i++) expect(Math.abs(middle(seen[i]!).x - end.x)).toBeLessThan(8)
  })

  test('the same whatever the frame rate', () => {
    const slow = play(LAUNCH, 'top', { steps: 75 }).seen
    const fast = play(LAUNCH, 'top', { steps: 300 }).seen
    for (let i = 0; i <= 75; i++) {
      expect(Math.hypot(slow[i]!.x - fast[i * 4]!.x, slow[i]!.y - fast[i * 4]!.y)).toBeLessThan(2)
      expect(apart(slow[i]!.angle, fast[i * 4]!.angle)).toBeLessThan(6)
    }
  })
})

describe('what doesn’t go to plan', () => {
  test('while the warp holds it stays, and its flame keeps burning', () => {
    const { run, lead } = play(LAUNCH, 'chase')
    const place = look(lead)
    const flames = new Set<number>()
    for (let i = 0; i < 60; i++) {
      stepWarp(run, 16, false)
      stepLead(lead, run, HEADING)
      expect(look(lead)).toEqual(place)
      flames.add(lead.flame)
    }
    expect(run.stage).toBe('hold')
    expect(Math.min(...flames)).toBeGreaterThan(0.5)
    expect(flames.size).toBeGreaterThan(10)
  })

  test.each([0.8, 0.95, 2])(
    'a heading that comes late (at %f) is approached, not jumped to',
    (at) => {
      const { run, lead, seen } = play(LAUNCH, 'top', { known: at })
      for (let i = 0; i < 80; i++) {
        stepWarp(run, 5, false)
        stepLead(lead, run, HEADING)
        seen.push(look(lead))
      }
      for (const [i, now] of seen.entries())
        if (i > 0) expect(apart(now.angle, seen[i - 1]!.angle)).toBeLessThan(6)
      expectShip(lead, 'top')
    },
  )

  test('a skip puts it at its end at once', () => {
    const run = createWarp('out', false)
    const lead = createLead(LAUNCH, 'chase', W, H)
    stepWarp(run, 900, false)
    stepLead(lead, run, HEADING)
    skipWarp(run)
    stepLead(lead, run, HEADING)
    expectShip(lead, 'chase')
  })

  test('the flash finds it at the ship, even with a heading of this very frame', () => {
    const { run, lead } = play(LAUNCH, 'top', { known: 2 })
    expect(apart(lead.angle, -90)).toBeLessThan(0.01)
    stepWarp(run, 16, true)
    expect(run.stage).toBe('reveal')
    stepLead(lead, run, HEADING)
    expectShip(lead, 'top')
    expect(lead.alpha).toBe(1)
    stepWarp(run, run.revealMs * L.under * 0.5, true)
    stepLead(lead, run, HEADING)
    expect(lead.alpha).toBeCloseTo(0.5, 5)
    stepWarp(run, run.revealMs * L.under * 0.5, true)
    stepLead(lead, run, HEADING)
    expect(lead.alpha).toBeCloseTo(0, 5)
  })

  test('a new window size moves its end', () => {
    const run = createWarp('out', false)
    const lead = createLead(LAUNCH, 'high', W, H)
    stepWarp(run, 1000, false)
    stepLead(lead, run, HEADING)
    sizeLead(lead, 1000, 700)
    stepWarp(run, run.runMs, false)
    stepLead(lead, run, HEADING)
    expectShip(lead, 'high', HEADING, 1000, 700)
  })
})

test('puffs come from behind it until three quarters, and are gone in half a second', () => {
  const run = createWarp('out', false)
  const lead = createLead(LAUNCH, 'chase', W, H)
  const alive = () => lead.puffs.filter((puff) => lead.clock - puff.at < L.puffs.gone).length
  let most = 0
  for (let i = 0; i < 510; i++) {
    // Nothing is made while it flies: the oldest place is used again, once its puff has gone.
    const { puffs, next, clock } = lead
    const [oldest, before] = [puffs[next]!, puffs[next]!.at]
    stepWarp(run, 5, false)
    stepLead(lead, run, HEADING)
    if (oldest.at !== before) expect(clock - before).toBeGreaterThanOrEqual(L.puffs.gone)
    most = Math.max(most, alive())
    if (run.elapsed > run.runMs * L.puffs.until + L.puffs.gone + 16) expect(alive()).toBe(0)
  }
  expect(most).toBeGreaterThan(10)
})
