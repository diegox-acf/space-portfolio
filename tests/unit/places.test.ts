import { Object3D, PerspectiveCamera, Vector3 } from 'three'
import { afterAll, describe, expect, test } from 'vitest'
import { experiments, extras, projects, roles, stack } from '../../content/index.ts'
import { buildSystemWorld } from '../../src/universe/system/assemble.ts'
import { directionAt } from '../../src/universe/system/paint.ts'

// The assembled scene against the real sky (FR-003, FR-005, FR-006): the object tree itself, so a
// wrong sign in a tilt or a turn is caught.
const lists = { projects, experiments, extras, roles, stack }
const camera = new PerspectiveCamera()
camera.position.set(0, 40, 40)
const at = (iso: string) => Date.parse(iso)
const worlds: { dispose: () => void }[] = []

function sceneOn(iso: string) {
  const world = buildSystemWorld(lists, 'low', at(iso))
  worlds.push(world)
  const step = (dt: number) => {
    world.place({ dt, time: 0, reduced: false, camera })
    world.root.updateMatrixWorld(true)
  }
  step(0)
  const find = (name: string): Object3D => world.root.getObjectByName(name)!
  return { world, step, find, place: (name: string) => find(name).getWorldPosition(new Vector3()) }
}
afterAll(() => worlds.forEach((world) => world.dispose()))

describe('Earth’s daylight (FR-005)', () => {
  // Where the sun stands overhead: latitude, and longitude from the time and that day's sundial.
  test.each([
    ['2026-12-23T12:00:00Z', -23.4, 0],
    ['2026-12-23T00:00:00Z', -23.4, 180],
    ['2026-06-21T18:00:00Z', 23.4, -90],
    ['2026-03-20T12:00:00Z', 0, 2],
  ])('%s: the sun is overhead near %d°, %d°', (iso, lat, lon) => {
    const { find, place } = sceneOn(iso)
    const earth = place('body:earth')
    const overhead = directionAt(lat, lon, new Vector3()).transformDirection(
      find('earth-globe').matrixWorld,
    )
    const sun = earth.clone().negate().normalize()
    expect((overhead.angleTo(sun) * 180) / Math.PI).toBeLessThan(3)
  })
})

describe('which way things go around', () => {
  /** The turn about the vertical axis from `a` to `b`, seen from above; positive is prograde. */
  const turned = (a: Vector3, b: Vector3) => Math.sign(a.z * b.x - a.x * b.z)

  test.each(['earth', 'mercury', 'jupiter'])('%s circles the sun counter-clockwise', (id) => {
    const { step, place } = sceneOn('2026-12-23T12:00:00Z')
    const before = place(`body:${id}`)
    step(0.1)
    expect(turned(before, place(`body:${id}`))).toBe(1)
  })

  test('the station goes around Earth the way the real one does', () => {
    const { step, place } = sceneOn('2026-12-23T12:00:00Z')
    const around = () => place('at:/experience').sub(place('body:earth'))
    let sum = 0
    let before = around()
    for (let i = 0; i < 40; i++) {
      step(1)
      const now = around()
      sum += Math.atan2(before.z * now.x - before.x * now.z, before.x * now.x + before.z * now.z)
      before = now
    }
    expect(sum).toBeCloseTo(Math.PI * 2, 0)
  })

  test('Earth turns eastward', () => {
    const { step, find } = sceneOn('2026-12-23T12:00:00Z')
    const zero = () =>
      directionAt(0, 0, new Vector3()).transformDirection(find('earth-globe').matrixWorld)
    const before = zero()
    step(2)
    expect(turned(before, zero())).toBe(1)
  })
})

describe('the Moon', () => {
  test('near full on 2026-12-23, and its near side faces Earth', () => {
    const { find, place } = sceneOn('2026-12-23T12:00:00Z')
    const earth = place('body:earth')
    const moon = place('body:moon')
    const out = moon.clone().sub(earth)
    expect((out.angleTo(earth) * 180) / Math.PI).toBeLessThan(20)
    const near = new Vector3(0, 0, 1).transformDirection(find('body:moon').matrixWorld)
    expect(near.angleTo(out.negate())).toBeLessThan(0.05)
  })
})
