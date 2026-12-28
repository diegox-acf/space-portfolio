import { describe, expect, test } from 'vitest'
import {
  createRocket,
  press,
  settled,
  stepRocket,
  type Moment,
  type Rocket,
} from '../../src/cursor/motion.ts'
import { motion } from '../../tokens/generated/tokens.ts'

// data-model.md › Rocket: the study's movement, made independent of the frame rate.
const C = motion.cursor
const base: Moment = { now: 0, x: 0, y: 0, movedAt: 0, free: true, calm: false, hole: null }

/** Moves the mouse along `path` (px at `ms`) for `ms`, at `hz` frames a second. */
function fly(
  path: (ms: number) => { x: number; y: number },
  ms: number,
  { hz = 60, rocket = createRocket(), change = {} as Partial<Moment>, from = 0 } = {},
): Rocket {
  const frame = 1000 / hz
  for (let i = 1; i <= Math.round(ms / frame); i++) {
    const now = from + i * frame
    stepRocket(rocket, { ...base, now, movedAt: now, ...path(i * frame), ...change }, frame)
  }
  return rocket
}
const straight = (degrees: number, speed: number) => (ms: number) => ({
  x: (Math.cos((degrees * Math.PI) / 180) * speed * ms) / 1000,
  y: (Math.sin((degrees * Math.PI) / 180) * speed * ms) / 1000,
})
/** Stands still where the rocket is, from `from` on. */
function rest(rocket: Rocket, ms: number, from: number, change: Partial<Moment> = {}) {
  const here = { x: rocket.x, y: rocket.y }
  for (let t = 16; t <= ms; t += 16)
    stepRocket(rocket, { ...base, ...here, now: from + t, movedAt: from, ...change }, 16)
}
const turn = (a: number, b: number) => Math.abs(((((a - b) % 360) + 540) % 360) - 180)

describe('the angle', () => {
  test('starts as an arrow: nose up-left (FR-003)', () => expect(createRocket().angle).toBe(-125))

  test.each([0, 90, 180, -60, 145])('faces its direction of travel: %i°', (degrees) =>
    expect(turn(fly(straight(degrees, 600), 700).angle, degrees)).toBeLessThan(1),
  )

  test('turns the short way round, never more than half a turn', () => {
    const rocket = fly(straight(170, 600), 800)
    const seen: number[] = [rocket.angle]
    const { x, y } = rocket
    for (let i = 1; i <= 40; i++) {
      const now = 800 + i * 16
      const go = straight(-170, 600)(i * 16)
      stepRocket(rocket, { ...base, now, movedAt: now, x: x + go.x, y: y + go.y }, 16)
      seen.push(rocket.angle)
    }
    const total = seen.slice(1).reduce((sum, a, i) => sum + turn(a, seen[i]!), 0)
    expect(turn(rocket.angle, -170)).toBeLessThan(2)
    expect(total).toBeLessThan(30)
  })

  test('a jump across the screen turns it at most half a turn', () => {
    const rocket = createRocket()
    let total = 0
    for (let i = 1; i <= 60; i++) {
      const before = rocket.angle
      stepRocket(rocket, { ...base, now: i * 16, movedAt: 16, x: 1200, y: 700 }, 16)
      if (i < 12) total += turn(rocket.angle, before)
    }
    expect(total).toBeLessThanOrEqual(180)
  })

  test('keeps its angle for a moment after stopping, then settles to the arrow', () => {
    const rocket = fly(straight(0, 600), 700)
    rest(rocket, C.keep - 20, 700)
    expect(turn(rocket.angle, 0)).toBeLessThan(3)
    rest(rocket, 1500, 700)
    expect(turn(rocket.angle, C.rest)).toBeLessThan(0.5)
  })

  test('docked it goes to the arrow angle at once, even while moving (FR-004)', () => {
    const rocket = fly(straight(0, 600), 700)
    const { x } = rocket
    fly((ms) => ({ x: x + ms * 0.6, y: 0 }), 600, { rocket, from: 700, change: { free: false } })
    expect(turn(rocket.angle, C.rest)).toBeLessThan(2)
    expect(rocket.flame).toBeLessThan(0.01)
  })
})

describe('the flame and the trail', () => {
  test('the flame grows with speed, up to its longest', () => {
    const slow = fly(straight(0, 200), 700).flame
    const fast = fly(straight(0, 500), 700).flame
    expect(slow).toBeCloseTo(200 / C.flame.full, 1)
    expect(fast).toBeCloseTo(500 / C.flame.full, 1)
    expect(fly(straight(0, 5000), 700).flame).toBeCloseTo(C.flame.max, 1)
  })

  test('dots fall behind the flame, a step apart, and are gone within half a second', () => {
    const rocket = fly(straight(0, 600), 700)
    const alive = rocket.dots.filter((dot) => 700 - dot.at < C.trail.gone)
    expect(alive.length).toBeGreaterThan(5)
    for (const dot of alive) {
      // The first ones fall while it still turns into its path.
      expect(Math.abs(dot.y)).toBeLessThan(2)
      expect(dot.x).toBeLessThanOrEqual(rocket.x - C.trail.behind + 1)
    }
    const places = alive.map((dot) => dot.x).sort((a, b) => a - b)
    places.slice(1).forEach((x, i) => expect(x - places[i]!).toBeGreaterThanOrEqual(C.trail.every))
    rest(rocket, 500, 700)
    expect(rocket.dots.every((dot) => 1200 - dot.at >= C.trail.gone)).toBe(true)
  })

  test('a slow movement and a docked rocket leave no dots', () => {
    expect(fly(straight(0, 150), 700).dots.every((dot) => dot.at === -Infinity)).toBe(true)
    const docked = fly(straight(0, 900), 700, { change: { free: false } })
    expect(docked.dots.every((dot) => dot.at === -Infinity)).toBe(true)
  })
})

describe('a press', () => {
  test('makes it duck, and come back', () => {
    const rocket = createRocket()
    press(rocket)
    expect(rocket.press).toBe(C.press.to)
    rest(rocket, 400, 0)
    expect(rocket.press).toBeGreaterThan(0.99)
  })
})

describe('the frame rate', () => {
  test('60 and 120 Hz end in the same place', () => {
    const [a, b] = [60, 120].map((hz) => fly(straight(40, 480), 400, { hz }))
    expect(turn(a!.angle, b!.angle)).toBeLessThan(2)
    expect(a!.flame).toBeCloseTo(b!.flame, 1)
  })

  test('one very slow frame overshoots nothing', () => {
    const rocket = fly(straight(0, 600), 300)
    stepRocket(rocket, { ...base, now: 2300, movedAt: 300, x: rocket.x, y: rocket.y }, 2000)
    expect(turn(rocket.angle, C.rest)).toBeLessThan(1)
    expect(rocket.flame).toBeGreaterThanOrEqual(0)
    expect(rocket.flame).toBeLessThan(0.01)
  })
})

describe('settling (FR-022)', () => {
  test('is settled at rest, and not while anything still moves', () => {
    const rocket = createRocket()
    const still = { ...base, now: 1000 }
    expect(settled(rocket, still)).toBe(true)
    fly(straight(0, 600), 300, { rocket })
    expect(settled(rocket, { ...still, now: 300, movedAt: 300 })).toBe(false)
  })

  test('comes to rest within two seconds of a fast flight, exactly on the arrow angle', () => {
    const rocket = fly(straight(20, 1500), 700)
    const here = { x: rocket.x, y: rocket.y }
    let now = 700
    while (!settled(rocket, { ...base, ...here, now, movedAt: 700 }) && now < 5000) {
      now += 16
      stepRocket(rocket, { ...base, ...here, now, movedAt: 700 }, 16)
    }
    expect(now).toBeLessThan(2700)
    expect(turn(rocket.angle, C.rest)).toBeLessThan(0.1)
  })

  test('waits for the moment in which it keeps its angle', () => {
    const rocket = fly(straight(C.rest, 600), 700)
    rest(rocket, 100, 700)
    expect(settled(rocket, { ...base, now: 800, movedAt: 700, x: rocket.x, y: rocket.y })).toBe(
      false,
    )
  })
})

describe('reduced motion (FR-020)', () => {
  test('stays the still arrow: no turn, flame, dots or duck', () => {
    const rocket = createRocket()
    press(rocket)
    fly(straight(0, 900), 500, { rocket, change: { calm: true } })
    expect(rocket).toMatchObject({ angle: C.rest, flame: 0, press: 1 })
    expect(rocket.dots.every((dot) => dot.at === -Infinity)).toBe(true)
    expect(
      settled(rocket, { ...base, now: 500, movedAt: 500, x: rocket.x, y: 0, calm: true }),
    ).toBe(true)
  })
})

describe('near a black hole (data-model.md › Pull; FR-013)', () => {
  const hole = { x: 0, y: 0, reach: 400 }
  /** Stands still `away` px left of the hole for a second. */
  const near = (away: number, change: Partial<Moment> = {}) => {
    const rocket = createRocket(-away, 0)
    rest(rocket, 1000, 0, { hole, ...change })
    return rocket
  }

  test('turns to it, longer and thinner with nearness, about twice as long at the centre', () => {
    const seen = [380, 300, 200, 100, 1].map((away) => near(away))
    for (const rocket of seen) expect(turn(rocket.angle, 0)).toBeLessThan(0.5)
    for (const [i, rocket] of seen.entries()) {
      if (i === 0) continue
      expect(rocket.long).toBeGreaterThan(seen[i - 1]!.long)
      expect(rocket.wide).toBeLessThan(seen[i - 1]!.wide)
    }
    expect(near(200).long).toBeCloseTo(1 + C.pull.long / 2, 2)
    expect(near(200).wide).toBeCloseTo(1 - C.pull.thin / 2, 2)
    expect(seen.at(-1)!.long).toBeGreaterThan(2)
    expect(seen.at(-1)!.long).toBeLessThan(2.2)
  })

  test('out of its reach, or with none, nothing pulls', () => {
    for (const rocket of [near(401), near(100, { hole: null })]) {
      expect(turn(rocket.angle, C.rest)).toBeLessThan(0.5)
      expect(rocket).toMatchObject({ long: 1, wide: 1 })
    }
  })

  test('the pull wins over the direction of travel, and springs back outside', () => {
    const rocket = fly((ms) => ({ x: -100, y: -100 + ms * 0.2 }), 600, {
      rocket: createRocket(-100, -100),
      change: { hole },
    })
    const toHole = (Math.atan2(-rocket.y, -rocket.x) * 180) / Math.PI
    expect(turn(rocket.angle, toHole)).toBeLessThan(12)
    rest(rocket, 1500, 600)
    expect(rocket.long).toBeCloseTo(1, 2)
    expect(turn(rocket.angle, C.rest)).toBeLessThan(0.5)
  })

  test('on its very centre it keeps the angle it has', () => {
    const rocket = near(60)
    rocket.angle = 40
    rest(Object.assign(rocket, { x: 0, y: 0, vx: 0, vy: 0 }), 500, 0, { hole })
    expect(turn(rocket.angle, 40)).toBeLessThan(0.5)
  })

  test('it settles while it is pulled, and wakes when the hole moves', () => {
    const rocket = near(200)
    const now = { ...base, x: -200, y: 0, now: 2000, movedAt: 0 }
    expect(settled(rocket, { ...now, hole })).toBe(true)
    expect(settled(rocket, { ...now, hole: { ...hole, y: 150 } })).toBe(false)
    expect(settled(rocket, { ...now, hole: null })).toBe(false)
  })

  test('reduced motion: neither turned nor stretched (FR-020)', () =>
    expect(near(50, { calm: true })).toMatchObject({ angle: C.rest, long: 1, wide: 1 }))
})
