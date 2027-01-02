import { describe, expect, test } from 'vitest'
import { planet404Motion as P } from '../../tokens/generated/planet-404.ts'
import { createFlight, wrap, type FlightState } from '../../src/universe/logic/flight.ts'
import {
  asideOf,
  createWay,
  crossed,
  DOTS,
  edgesOutside,
  flyNearEdge,
  fromSun,
  lampLit,
  lampShows,
  leavingView,
  letGo,
  PLANET,
  toPlanet,
  type Way,
} from '../../src/universe/logic/heliopause.ts'
import { steerToward } from '../../src/universe/logic/steer.ts'
import { LAYOUT } from '../../src/universe/system/layout.ts'

// contracts/way-through.md, W1 to W5 and › The ship; SC-001; D-154, D-157.
const planet = [{ x: PLANET.x, z: PLANET.z, radius: PLANET.radius }]
const { edge, edgeHard, flare } = LAYOUT.planet404
const LAMP = Math.atan2(PLANET.z, PLANET.x)

/** A ship on its way straight out from the sun, at an angle from the lamp's direction. */
function outward(angle: number, from = 80): FlightState {
  const a = LAMP + angle
  const s = createFlight(
    Math.cos(a) * from,
    Math.sin(a) * from,
    Math.atan2(-Math.cos(a), -Math.sin(a)),
  )
  s.input.thrust = 1
  return s
}

const step = (way: Way, s: FlightState, dt = 1 / 60, outside = false) =>
  flyNearEdge(way, s, dt, planet, false, outside)

/** Flies until it is through or `seconds` have gone; the time it took, or null. */
function fly(way: Way, s: FlightState, seconds: number, dt = 1 / 60): number | null {
  for (let t = dt; t < seconds; t += dt) if (step(way, s, dt) === 'passed') return t
  return null
}

/** On the course, with the count at about `held` seconds. */
function counting(held: number) {
  const s = outward(0)
  const way = createWay()
  while (way.held < held) step(way, s)
  return { s, way }
}

describe('who gets through (SC-001)', () => {
  for (const boost of [false, true])
    for (const fps of [30, 60, 120])
      test(`only the lamp's direction, at the first try: boost ${boost}, ${fps} frames a second`, () => {
        const through: number[] = []
        for (let i = 0; i < 36; i++) {
          const s = outward((i * Math.PI) / 18, 60)
          s.input.boost = boost
          const way = createWay()
          let touched = false
          for (let t = 0; t < 40; t += 1 / fps) {
            if (step(way, s, 1 / fps) === 'passed') {
              through.push(i * 10)
              break
            }
            const out = fromSun(s)
            touched ||= out > LAYOUT.edge
            // Turned back: that was the first try.
            if (touched && out < 95) break
            expect(out).toBeLessThanOrEqual(LAYOUT.edgeHard + 1e-9)
          }
        }
        expect(through).toEqual([0])
      })

  test('three seconds, however fast the ship is, and before the usual hard edge', () => {
    for (const boost of [false, true])
      for (const fps of [30, 60, 120]) {
        const s = outward(0)
        s.input.boost = boost
        const way = createWay()
        let started: number | null = null
        let t = 0
        for (; t < 20; t += 1 / fps) {
          const event = step(way, s, 1 / fps)
          if (way.held > 0) started ??= t
          if (event) break
        }
        expect(t - started!).toBeGreaterThan(P.hold - 0.05)
        expect(t - started!).toBeLessThan(P.hold + 0.05)
        expect(fromSun(s)).toBeGreaterThan(LAYOUT.edge)
        expect(fromSun(s)).toBeLessThan(LAYOUT.edgeHard)
        expect(way).toEqual({ held: 0, idle: 0, since: 0 })
      }
  })

  test('steering at it by hand from anywhere near, and then in reach of a landing', () => {
    for (const [x, z] of [
      [20, 22],
      [-25, 15],
      [60, -20],
    ] as const) {
      const s = createFlight(x, z)
      const way = createWay()
      let outside = false
      let t = 0
      for (; t < 40 && toPlanet(s) - PLANET.radius > PLANET.reach; t += 1 / 60) {
        steerToward(s, PLANET, s.input)
        s.input.thrust = 1
        if (step(way, s, 1 / 60, outside) === 'passed') outside = true
      }
      expect(outside).toBe(true)
      expect(t).toBeLessThan(25)
    }
  })
})

describe('once it is through, it stays through', () => {
  /** Every place a count can start from, the nose on the lamp or a little off it. */
  const starts: [number, number, number][] = []
  for (let from = P.from + 0.5; from < LAYOUT.edge; from += 1.5)
    for (let angle = -0.45; angle <= 0.451; angle += 0.05)
      for (const off of [-0.08, 0, 0.08]) {
        const s = outward(angle, from)
        if (asideOf(s) < P.aside) starts.push([from, angle, off])
      }

  test('from everywhere a count can start: held thrust leads to the planet, never back first', () => {
    expect(starts.length).toBeGreaterThan(200)
    let passed = 0
    for (const [from, angle, off] of starts) {
      const s = outward(angle, from)
      s.heading = Math.atan2(s.x - PLANET.x, s.z - PLANET.z) + off
      s.speed = 6
      const way = createWay()
      let outside = false
      let last = { x: s.x, z: s.z }
      for (let t = 0; t < 30 && toPlanet(s) > edge; t += 1 / 60) {
        const event = step(way, s, 1 / 60, outside)
        if (outside) expect(asideOf(s)).toBeLessThan(edge + flare + 1)
        if (event === 'inside') throw new Error(`Back inside from ${from}, ${angle}, ${off}`)
        if (event === 'passed') outside = true
        expect(Math.hypot(s.x - last.x, s.z - last.z)).toBeLessThan(1)
        last = { x: s.x, z: s.z }
      }
      // A little off can slip out of the wider aim: then it isn't let through at all.
      if (!outside) continue
      passed++
      expect(toPlanet(s)).toBeLessThanOrEqual(edge)
    }
    expect(passed).toBeGreaterThan(starts.length / 2)
  })

  test('turned round at once, it flies home', () => {
    const s = outward(0.35, 97)
    s.heading = Math.atan2(s.x - PLANET.x, s.z - PLANET.z)
    s.speed = 6
    const way = createWay()
    let outside = false
    for (let t = 0; t < 6 && !outside; t += 1 / 60) outside = step(way, s) === 'passed'
    expect(outside).toBe(true)
    s.heading = Math.atan2(s.x, s.z)
    let event = null
    for (let t = 0; t < 8 && !event; t += 1 / 60) event = step(way, s, 1 / 60, true)
    expect(event).toBe('inside')
  })
})

describe('the count (W1 to W4)', () => {
  test('a drifting ship never starts it, nor one that backs up', () => {
    const s = outward(0, 92)
    s.input.thrust = 0
    s.speed = 12
    const way = createWay()
    expect(fly(way, s, 6)).toBeNull()
    expect(way.held).toBe(0)
    const back = outward(0, 95)
    back.speed = -3
    step(way, back)
    expect(way.held).toBe(0)
  })

  test('it needs the lamp ahead, from a place near it, inside the edge', () => {
    const way = createWay()
    const aside = outward(0, 92)
    aside.speed = 5
    aside.heading += P.aim + 0.02
    step(way, aside)
    expect(way.held).toBe(0)
    // Past the edge without a count, the edge has the ship already.
    const late = outward(0, LAYOUT.edge + 1)
    late.speed = 5
    step(way, late)
    expect(way.held).toBe(0)
    const inside = outward(0, P.from - 3)
    inside.speed = 5
    step(way, inside)
    expect(way.held).toBe(0)
  })

  test('a small swerve is fine; turning away after two seconds ends it at once', () => {
    const swerve = counting(2)
    swerve.s.heading += 0.25
    step(swerve.way, swerve.s)
    expect(swerve.way.held).toBeGreaterThan(2)
    const { s, way } = counting(2)
    s.heading += P.keep + 0.05
    step(way, s)
    expect(way.held).toBe(0)
    // And the usual edge brings it home.
    s.input.turn = 0.4
    expect(fly(way, s, 1)).toBeNull()
    s.input.turn = 0
    fly(way, s, 8)
    expect(fromSun(s)).toBeLessThan(LAYOUT.edge)
  })

  test('one tap of a turning key while it counts is no loss', () => {
    const { s, way } = counting(1)
    s.input.turn = 1
    for (let i = 0; i < 5; i++) step(way, s)
    s.input.turn = 0
    expect(way.held).toBeGreaterThan(1)
    expect(fly(way, s, 4)).not.toBeNull()
  })

  test('without thrust it stands still for a second, and then goes on (W3a, D-157)', () => {
    const { s, way } = counting(1.5)
    const { held } = way
    s.input.thrust = 0
    for (let i = 0; i < 54; i++) step(way, s)
    expect(way.held).toBe(held)
    s.input.thrust = 1
    const more = fly(way, s, 4)
    expect(more).toBeCloseTo(P.hold - held, 1)
  })

  test('after more than a second it is lost, and a ship nobody flies never gets through', () => {
    const { s, way } = counting(2.9)
    s.input.thrust = 0
    for (let i = 0; i < 62; i++) step(way, s)
    expect(way.held).toBe(0)
    expect(fly(way, s, 10)).toBeNull()
  })

  test('no time passes while the flight is paused (W4)', () => {
    const { s, way } = counting(2)
    const before = { ...way }
    step(way, s, 0)
    expect(way).toEqual(before)
  })
})

describe('the ship', () => {
  test('the edge pulls more and more while it counts, and never turns the ship', () => {
    const s = outward(0)
    s.input.boost = true
    const way = createWay()
    const { heading } = s
    let slowest = Infinity
    for (let t = 0; t < 10; t += 1 / 60) {
      if (step(way, s) === 'passed') break
      expect(s.heading).toBeCloseTo(heading, 9)
      if (way.held > 0) slowest = Math.min(slowest, s.speed)
    }
    expect(slowest).toBeLessThan(P.slow + 1)
  })

  test('through: slow for a moment, then a long flight, held in the lane (D-159)', () => {
    for (const aside of [-0.9, 0.9]) {
      const { s, way } = counting(2)
      s.input.boost = true
      fly(way, s, 3)
      s.heading += aside
      let fast = 0
      for (let t = 0; t < 20; t += 1 / 60) {
        const passing = way.since !== null && way.since < P.pass - 0.1
        if (step(way, s, 1 / 60, true) === 'inside') break
        if (passing) expect(s.speed).toBeLessThan(P.through + 0.5)
        fast = Math.max(fast, s.speed)
        expect(asideOf(s)).toBeLessThanOrEqual(edgeHard + flare + 1e-9)
      }
      expect(fast).toBeGreaterThan(P.through * 1.5)
    }
  })

  test('from the edge to the land prompt: about 8 seconds, 6 with boost', () => {
    for (const [boost, least, most] of [
      [false, 7.5, 10],
      [true, 5, 7],
    ] as const) {
      const { s, way } = counting(2)
      s.input.boost = boost
      for (let t = 0; t < 2 && step(way, s) !== 'passed'; t += 1 / 60);
      let t = 0
      for (; t < 40 && toPlanet(s) - PLANET.radius > PLANET.reach; t += 1 / 60) {
        steerToward(s, PLANET, s.input)
        step(way, s, 1 / 60, true)
      }
      expect(t).toBeGreaterThan(least)
      expect(t).toBeLessThan(most)
    }
  })

  test('the lane is wide at the edge and ends around the planet', () => {
    const at = (from: number) =>
      edgesOutside({ x: Math.cos(LAMP) * from, z: Math.sin(LAMP) * from })
    expect(at(100).edge).toBeCloseTo(edge + flare)
    expect(at(160).edge).toBeCloseTo(edge + flare / 2)
    expect(at(220)).toMatchObject({ edge, edgeHard })
    expect(at(240).x).toBeCloseTo(PLANET.x)
  })

  test('home by hand: nothing holds it at the edge, and it says so once', () => {
    const s = createFlight(PLANET.x - 4, PLANET.z, 0)
    const way = createWay()
    let events = 0
    let outside = true
    for (let t = 0; t < 20; t += 1 / 60) {
      steerToward(s, { x: 0, z: 0 }, s.input)
      if (step(way, s, 1 / 60, outside) === 'inside') {
        events++
        outside = false
      }
    }
    expect(events).toBe(1)
    expect(fromSun(s)).toBeLessThan(LAYOUT.edge - 5)
  })

  test('handed back by the autopilot outside the lane: turned to it, with no jump', () => {
    const a = LAMP + 0.6
    const s = createFlight(Math.cos(a) * 110, Math.sin(a) * 110)
    expect(asideOf(s)).toBeGreaterThan(edgeHard + flare)
    const { x, z } = s
    step(createWay(), s, 1 / 60, true)
    expect(Math.hypot(s.x - x, s.z - z)).toBeLessThan(0.1)
  })

  test('an autopilot flight crosses both borders without a count', () => {
    const inside = { x: PLANET.x * 0.45, z: PLANET.z * 0.45 }
    const out = { x: PLANET.x * 0.46, z: PLANET.z * 0.46 }
    expect(crossed(inside, false, true)).toBeNull()
    expect(crossed(out, false, true)).toBe('passed')
    expect(crossed(out, false, false)).toBeNull()
    expect(crossed(out, true, false)).toBeNull()
    expect(crossed(inside, true, false)).toBe('inside')
    expect(Math.abs(wrap(LAMP + (LAYOUT.planet404.longitude * Math.PI) / 180))).toBeLessThan(1e-9)
  })
})

describe('what shows (› What shows)', () => {
  const view = { words: false, dots: 0 as number | null, stretch: 0 }

  test('nothing, then the words after a moment, nine dots and the stars', () => {
    expect(leavingView(createWay(), view)).toEqual({ words: false, dots: 0, stretch: 0 })
    expect(leavingView({ held: 0.2, idle: 0, since: null }, view).words).toBe(false)
    expect(leavingView({ held: 1.5, idle: 0, since: null }, view)).toEqual({
      words: true,
      dots: 5,
      stretch: 0.5,
    })
    // All nine before it lets go.
    expect(leavingView({ held: P.hold - 0.1, idle: 0, since: null }, view).dots).toBe(DOTS)
  })

  test('through: the words stay, the lines fall back', () => {
    const way = createWay()
    letGo(way)
    expect(leavingView(way, view)).toEqual({ words: true, dots: null, stretch: 1 })
    way.since = P.pass / 2
    expect(leavingView(way, view).stretch).toBeCloseTo(0.5)
  })

  test('the lamp: 4 · 0 · 4, over and over; out near the planets it can’t be seen', () => {
    expect([lampLit(0), lampLit(1), lampLit(1.4), lampLit(4.9), lampLit(11)]).toEqual([
      true,
      false,
      true,
      false,
      true,
    ])
    expect(lampLit(11.31 * 5 + 1)).toBe(false)
    expect([30, 70, 77.5, 85, 110].map(lampShows)).toEqual([0, 0, 0.5, 1, 1])
  })
})
