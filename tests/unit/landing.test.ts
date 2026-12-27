import { describe, expect, test } from 'vitest'
import { experiments, extras, projects, roles, stack } from '../../content/index.ts'
import { layout, motion } from '../../tokens/generated/tokens.ts'
import type { CameraPose } from '../../src/universe/logic/cameras.ts'
import {
  blocksView,
  createLanding,
  framePose,
  startTakeOff,
  stepLanding,
  type LandingRun,
  type Scene,
  type View,
} from '../../src/universe/logic/landing.ts'
import { createClocks } from '../../src/universe/logic/clocks.ts'
import { ROCK_AROUND, trailReach } from '../../src/universe/logic/comet.ts'
import { freeArea } from '../../src/universe/logic/free-area.ts'
import { createPlaces } from '../../src/universe/logic/places.ts'
import { buildScenery, buildWorld, type Destination } from '../../src/universe/logic/world.ts'
import { BODIES } from '../../src/universe/system/bodies.ts'
import { LAYOUT } from '../../src/universe/system/layout.ts'

// data-model.md › Framing, research R6: the landing camera as a pure timetable.
const lists = { projects, experiments, extras, roles, stack }
const world = buildWorld(lists)
const DATE = Date.UTC(2026, 11, 24, 12)
const viewOf = (width: number, height: number): View => ({
  aspect: width / height,
  phone: width < layout.breakpoint.card,
  width,
  height,
})
const LAPTOP = viewOf(1280, 800)
const PHONE = viewOf(390, 844)
const linear = (t: number) => t

const by = (kind: Destination['kind']) => world.find((d) => d.kind === kind)!
const pose = (): CameraPose => ({ px: 0, py: 0, pz: 0, lx: 0, ly: 0, lz: 0 })

function sceneAt(date = DATE): Scene & { update: (planet: number, local: number) => void } {
  const places = createPlaces(world, buildScenery(lists), date)
  return { places, update: places.update }
}
const spotOf = (scene: Scene, d: Destination) => scene.places.placed.find((p) => p.id === d.id)!

/** Where a point lands on the screen: −1…1 from the left and from the bottom. */
function onScreen(p: CameraPose, at: { x: number; y: number; z: number }, view: View) {
  const f = [p.lx - p.px, p.ly - p.py, p.lz - p.pz]
  const fl = Math.hypot(...f)
  const [fx, fy, fz] = f.map((v) => v / fl) as [number, number, number]
  const rl = Math.hypot(fz, fx)
  const [rx, rz] = [-fz / rl, fx / rl]
  const [ux, uy, uz] = [-rz * fy, rz * fx - rx * fz, rx * fy]
  const d = [at.x - p.px, at.y - p.py, at.z - p.pz] as const
  const depth = d[0] * fx + d[1] * fy + d[2] * fz
  const half = Math.tan((motion.cameras.fov * Math.PI) / 360) * depth
  return {
    x: (d[0] * rx + d[2] * rz) / (half * view.aspect),
    y: (d[0] * ux + d[1] * uy + d[2] * uz) / half,
    depth,
  }
}

const far: CameraPose = { px: 40, py: 20, pz: 40, lx: 0, ly: 0, lz: 0 }
const land = (scene: Scene, d: Destination, from = far, reduced = false) =>
  createLanding(d, scene, from, reduced)
const settle = (run: LandingRun, scene: Scene, view = LAPTOP) => {
  const out = pose()
  stepLanding(run, motion.duration.land / 1000, linear, scene, view, false, out)
  return out
}

/** The black hole and the comet have a view of their own (D-119, D-127). */
const OWN_VIEW = new Set(['/dev/null', '/now'])

describe('the framing F1 (D-087)', () => {
  test('on a laptop every destination sits left of centre, at mid height', () => {
    const scene = sceneAt()
    for (const d of world.filter((w) => !OWN_VIEW.has(w.id))) {
      const at = onScreen(settle(land(scene, d), scene), spotOf(scene, d), LAPTOP)
      expect(at.x, d.id).toBeGreaterThan(-0.5)
      expect(at.x, d.id).toBeLessThan(-0.3)
      expect(Math.abs(at.y), d.id).toBeLessThan(0.15)
    }
  })

  test('on a phone it sits above the sheet, in the middle, and further away', () => {
    const scene = sceneAt()
    for (const d of world.filter((w) => !OWN_VIEW.has(w.id))) {
      const at = onScreen(settle(land(scene, d), scene, PHONE), spotOf(scene, d), PHONE)
      expect(Math.abs(at.x), d.id).toBeLessThan(0.05)
      expect(at.y, d.id).toBeGreaterThan(0.35)
      const laptop = onScreen(settle(land(scene, d), scene), spotOf(scene, d), LAPTOP)
      expect(at.depth, d.id).toBeGreaterThan(laptop.depth)
    }
  })

  test('the distance counts from the frame radius, with a closest; the Moon is framed closer', () => {
    const scene = sceneAt()
    const away = (d: Destination) => {
      const p = settle(land(scene, d), scene)
      const at = spotOf(scene, d)
      return Math.hypot(p.px - at.x, p.py - at.y, p.pz - at.z)
    }
    expect(away(by('sun'))).toBeCloseTo(by('sun').framing.radius * motion.framing.distance, 3)
    expect(away(by('asteroid'))).toBeCloseTo(motion.framing.min, 3)
    const moon = world.find((d) => d.host === 'moon')!
    expect(away(moon)).toBeLessThan(motion.framing.min)
  })
})

describe('which side it looks from', () => {
  test('Earth from its sunlit side when the Moon is elsewhere, turned aside when it is in front', () => {
    const earth = by('earth')
    let clear = 0
    let turned = 0
    for (let day = 0; day < 30; day++) {
      const scene = sceneAt(DATE + day * 864e5)
      const { earth: e, moon } = scene.places.bodies
      const p = settle(land(scene, earth), scene)
      const camera = Math.atan2(p.pz - e.z, p.px - e.x)
      const angle = (a: number) => Math.abs(Math.atan2(Math.sin(a - camera), Math.cos(a - camera)))
      const sun = angle(Math.atan2(-e.z, -e.x))
      const toMoon = angle(Math.atan2(moon.z - e.z, moon.x - e.x))
      expect(toMoon, `day ${day}`).toBeGreaterThan(motion.framing.moonTurn - 0.01)
      expect(sun, `day ${day}`).toBeLessThan(motion.framing.moonTurn + 0.01)
      if (sun < 0.01) clear++
      else turned++
    }
    expect(clear).toBeGreaterThan(10)
    expect(turned).toBeGreaterThan(3)
  })

  test('Earth never covers the station or the Moon’s mission, for as long as the card is open', () => {
    const moon = world.find((d) => d.host === 'moon')!
    for (const d of [by('station'), moon])
      for (let day = 0; day < 30; day += 3) {
        const start = DATE + day * 864e5
        const scene = sceneAt(start)
        const run = land(scene, d)
        const out = pose()
        // Two minutes: three turns of the station (D-085: 92.7 minutes in 40 seconds).
        for (let s = 0; s < 120; s += 0.25) {
          scene.update(start + s * 63_300_000, start + s * 139_050)
          stepLanding(run, 0.25, linear, scene, LAPTOP, false, out)
          if (s < 3) continue
          const at = spotOf(scene, d)
          const earth = { ...scene.places.bodies.earth, radius: BODIES.earth.size }
          expect(blocksView(out, at, earth, 0), `${d.id}, day ${day}, ${s} s`).toBe(false)
          const gap = Math.hypot(out.px - earth.x, out.py - earth.y, out.pz - earth.z)
          expect(gap, `${d.id}, day ${day}, ${s} s`).toBeGreaterThan(earth.radius + 0.3)
        }
      }
  })

  test('the rest from where the camera came', () => {
    const scene = sceneAt()
    const mission = world.find((d) => d.kind === 'mission' && d.host !== 'moon')!
    const at = spotOf(scene, mission)
    for (const a of [0, 1.5, 3, 4.5]) {
      const from = { ...far, px: at.x + Math.cos(a) * 15, pz: at.z + Math.sin(a) * 15 }
      const p = settle(land(scene, mission, from), scene)
      const side = Math.atan2(p.pz - at.z, p.px - at.x)
      const off = Math.atan2(Math.sin(side - a), Math.cos(side - a))
      expect(Math.abs(off)).toBeLessThan(0.4)
    }
  })
})

describe('the timetable', () => {
  test('starts at the camera it had, hides the ship, opens the card, then settles', () => {
    const scene = sceneAt()
    const run = land(scene, by('sun'))
    const out = pose()
    stepLanding(run, 0, linear, scene, LAPTOP, false, out)
    for (const key of ['px', 'py', 'pz', 'lx', 'ly', 'lz'] as const)
      expect(out[key]).toBeCloseTo(far[key], 9)
    const total = motion.duration.land / 1000
    const marks = { ship: 0, card: 0, done: 0 }
    for (let s = 0; s < total + 0.2; s += 0.01) {
      stepLanding(run, 0.01, linear, scene, LAPTOP, false, out)
      if (run.shipGone && !marks.ship) marks.ship = s
      if (run.cardOpen && !marks.card) marks.card = s
      if (run.settled && !marks.done) marks.done = s
    }
    expect(marks.ship).toBeCloseTo(total * motion.landing.shipGone, 1)
    expect(marks.card).toBeCloseTo(total * motion.landing.cardAt, 1)
    expect(marks.done).toBeCloseTo(total, 1)
    // SC-004: the card is readable within 3 seconds of pressing Land.
    expect(marks.card).toBeLessThan(2)
  })

  test('landed, the camera follows a body that moves and keeps circling slowly', () => {
    const scene = sceneAt()
    const mission = world.find((d) => d.kind === 'mission' && d.host !== 'moon')!
    const run = land(scene, mission)
    settle(run, scene)
    const before = pose()
    stepLanding(run, 0, linear, scene, LAPTOP, false, before)
    scene.update(DATE + 30 * 864e5, DATE)
    const after = pose()
    stepLanding(run, 1, linear, scene, LAPTOP, false, after)
    expect(onScreen(after, spotOf(scene, mission), LAPTOP).x).toBeCloseTo(-0.42, 1)
    expect(Math.hypot(after.px - before.px, after.pz - before.pz)).toBeGreaterThan(0.5)
  })

  test('reduced motion: a cut, then a still camera', () => {
    const scene = sceneAt()
    const run = land(scene, by('sun'), far, true)
    const out = pose()
    stepLanding(run, 0, linear, scene, LAPTOP, true, out)
    expect(run).toMatchObject({ shipGone: true, cardOpen: true, settled: true })
    const first = { ...out }
    stepLanding(run, 5, linear, scene, LAPTOP, true, out)
    expect(out).toEqual(first)
  })

  test('switched on mid-swoop, it finishes the swoop at once', () => {
    const scene = sceneAt()
    const run = land(scene, by('sun'))
    const out = pose()
    stepLanding(run, 0.4, linear, scene, LAPTOP, false, out)
    expect(run.cardOpen).toBe(false)
    stepLanding(run, 0.016, linear, scene, LAPTOP, true, out)
    expect(run).toMatchObject({ cardOpen: true, settled: true })
  })

  test('take-off goes from the camera it has to the flight camera', () => {
    const from = pose()
    const at = { x: 5, y: 0, z: 5 }
    framePose(at, by('sun').framing, 1, LAPTOP, from)
    const off = startTakeOff(from, at)
    const out = pose()
    off.step(0, linear, far, at, false, out)
    expect(out.px).toBeCloseTo(from.px, 9)
    expect(out.lz).toBeCloseTo(from.lz, 9)
    expect(off.step(motion.duration.takeOff / 2000, linear, far, at, false, out)).toBe(false)
    expect(off.step(motion.duration.takeOff / 2000, linear, far, at, false, out)).toBe(true)
    expect(out.px).toBeCloseTo(far.px, 6)
    expect(out.lz).toBeCloseTo(far.lz, 6)
    expect(startTakeOff(from, at).step(0, linear, far, at, true, out)).toBe(true)
  })

  test('landing without a flight before it (a shared link) starts settled', () => {
    const scene = sceneAt()
    const run = createLanding(by('earth'), scene, null)
    expect(run).toMatchObject({ shipGone: true, cardOpen: true, settled: true })
  })
})

describe('the comet, seen from ahead (feature 007, D-127)', () => {
  const comet = by('comet')

  // SC-003: 13 screens, the first 20 minutes, five start dates.
  const SCREENS = [
    [1280, 800],
    [1366, 768],
    [1920, 1080],
    [1024, 768],
    [768, 1024],
    [640, 800],
    [844, 390],
    [412, 839],
    [393, 659],
    [390, 844],
    [375, 553],
    [360, 640],
    [320, 568],
  ] as const
  const DATES = ['2026-12-27', '2027-03-15', '2027-07-01', '2027-10-10', '2028-02-01']

  test.each(SCREENS)('all of it in the free part of a %i × %i screen', (width, height) => {
    const view = viewOf(width, height)
    const free = freeArea(width, height)
    for (const start of DATES) {
      const date = Date.parse(start)
      const clocks = createClocks(date)
      const scene = sceneAt(date)
      const run = createLanding(comet, scene, null)
      const out = pose()
      let last = 0
      for (let s = 0; s <= 1200; s += 2) {
        if (s) clocks.step(2, false)
        scene.update(clocks.planetDate, clocks.localDate)
        stepLanding(run, s ? 2 : 0, linear, scene, view, false, out)
        const at = spotOf(scene, comet)
        const where = `${start}, ${s} s`
        const px = (p: { x: number; y: number; z: number }) => {
          const seen = onScreen(out, p, view)
          expect(seen.depth, where).toBeGreaterThan(0.5)
          return { x: ((seen.x + 1) / 2) * width, y: ((1 - seen.y) / 2) * height, seen }
        }
        const inside = (x: number, y: number, what: string) => {
          expect(x, `${what}, ${where}`).toBeGreaterThan(free.left - 0.5)
          expect(x, `${what}, ${where}`).toBeLessThan(free.right + 0.5)
          expect(y, `${what}, ${where}`).toBeGreaterThan(free.top - 0.5)
          expect(y, `${what}, ${where}`).toBeLessThan(free.bottom + 0.5)
        }
        const middle = px(at)
        const half =
          ((ROCK_AROUND / middle.seen.depth) * height) /
          2 /
          Math.tan((motion.cameras.fov * Math.PI) / 360)
        inside(middle.x - half, middle.y - half, 'rock')
        inside(middle.x + half, middle.y + half, 'rock')
        const far = Math.hypot(at.x, at.z)
        const tip = trailReach(at.x, at.z)
        const end = px({ x: at.x * (1 + tip / far), y: at.y, z: at.z * (1 + tip / far) })
        inside(end.x, end.y, 'trail')
        // From ahead: the rock in front, the trail away behind it, up and to the right.
        expect(end.seen.depth, where).toBeGreaterThan(middle.seen.depth)
        expect(end.x, where).toBeGreaterThan(middle.x)
        expect(end.y, where).toBeLessThan(middle.y)
        // It keeps its size (its depth changes by under 1 % a second) and stays out of everything.
        const { depth } = middle.seen
        if (last) expect(Math.abs(depth / last - 1), where).toBeLessThan(0.02)
        last = depth
        expect(Math.hypot(out.px, out.py, out.pz), where).toBeGreaterThan(LAYOUT.sun.radius + 3)
        for (const [id, body] of Object.entries(BODIES)) {
          const b = scene.places.bodies[id as keyof typeof BODIES]
          const gap = Math.hypot(out.px - b.x, out.py - b.y, out.pz - b.z)
          expect(gap, `${id}, ${where}`).toBeGreaterThan(body.size + 0.3)
        }
      }
    }
  })

  test('it swoops there like everywhere, and stands still under reduced motion', () => {
    const scene = sceneAt()
    const run = land(scene, comet)
    const out = pose()
    stepLanding(run, 0, linear, scene, LAPTOP, false, out)
    expect(out.px).toBeCloseTo(far.px, 9)
    settle(run, scene)
    const calm = pose()
    stepLanding(run, 3, linear, scene, LAPTOP, true, calm)
    const later = pose()
    stepLanding(run, 3, linear, scene, LAPTOP, true, later)
    expect(later).toEqual(calm)
  })

  test('a sheet over nearly the whole screen still gives a view', () => {
    const scene = sceneAt()
    const out = pose()
    stepLanding(createLanding(comet, scene, null), 0, linear, scene, viewOf(600, 260), false, out)
    for (const value of Object.values(out)) expect(Number.isFinite(value)).toBe(true)
  })
})

describe('what is in the way', () => {
  const camera: CameraPose = { px: 10, py: 0, pz: 0, lx: 0, ly: 0, lz: 0 }
  const at = { x: 0, y: 0, z: 0 }

  test('a body on the line between the camera and the destination', () => {
    expect(blocksView(camera, at, { x: 5, y: 0, z: 0, radius: 1 })).toBe(true)
    expect(blocksView(camera, at, { x: 5, y: 0, z: 1.4, radius: 1 })).toBe(true)
  })
  test('not one beside it, behind the camera, or behind the destination', () => {
    expect(blocksView(camera, at, { x: 5, y: 0, z: 3, radius: 1 })).toBe(false)
    expect(blocksView(camera, at, { x: 14, y: 0, z: 0, radius: 1 })).toBe(false)
    expect(blocksView(camera, at, { x: -4, y: 0, z: 0, radius: 1 })).toBe(false)
  })
})
