import {
  InstancedMesh,
  Mesh,
  PerspectiveCamera,
  Points,
  Line,
  type BufferGeometry,
  type Material,
  type Object3D,
  Vector3,
} from 'three'
import { describe, expect, test, vi } from 'vitest'
import { experiments, extras, projects, roles, stack } from '../../content/index.ts'
import { aroundEarth, satelliteAngles } from '../../src/universe/logic/places.ts'
import { HOLE } from '../../src/universe/logic/area.ts'
import { LAYOUT } from '../../src/universe/system/layout.ts'
import { buildSystemWorld } from '../../src/universe/system/assemble.ts'
import { motion } from '../../tokens/generated/tokens.ts'

// contracts/world.md › Checks: the whole System scene, every tier (research R1).
const lists = { projects, experiments, extras, roles, stack }
const DATE = Date.UTC(2026, 11, 23, 12)
const camera = new PerspectiveCamera()
camera.position.set(0, 40, 40)
const frame = { dt: 0, time: 0, reduced: false, camera }

const drawn = (object: Object3D): object is Mesh =>
  object instanceof Mesh || object instanceof Points || object instanceof Line

function count(root: Object3D) {
  let objects = 0
  let triangles = 0
  root.traverse((object) => {
    if (!drawn(object)) return
    objects++
    if (!(object instanceof Mesh)) return
    const geometry = object.geometry as BufferGeometry
    const corners = geometry.index ? geometry.index.count : geometry.getAttribute('position').count
    triangles += (corners / 3) * (object instanceof InstancedMesh ? object.count : 1)
  })
  return { objects, triangles }
}

describe('the System scene budget', () => {
  for (const tier of ['high', 'medium', 'low'] as const) {
    test(`${tier}: at most 80 objects and under 140k triangles`, () => {
      const world = buildSystemWorld(lists, tier, DATE)
      const { objects, triangles } = count(world.root)
      world.dispose()
      expect(objects).toBeLessThanOrEqual(80)
      expect(triangles).toBeLessThan(140_000)
    })
  }

  // Feature 006, D-119: the whole sky moves, so that the hole is at the origin.
  test('beside the black hole: it stands at the origin, the small things are gone', () => {
    const world = buildSystemWorld(lists, 'high', DATE)
    const scaleOf = () => world.root.getObjectByName('body:black-hole')!.scale.x
    const at = (name: string) =>
      world.root.getObjectByName(name)!.getWorldPosition(new Vector3()).toArray()
    const shown = (name: string) => {
      for (let o = world.root.getObjectByName(name) ?? null; o; o = o.parent)
        if (!o.visible) return false
      return true
    }
    world.place(frame)
    const earth = at('body:earth')
    const far = scaleOf()
    world.place({ ...frame, area: 'void' })
    for (const n of at('body:black-hole')) expect(n).toBeCloseTo(0, 6)
    expect(at('body:earth')[0]).toBeCloseTo(earth[0]! - HOLE.x, 4)
    expect(at('body:earth')[2]).toBeCloseTo(earth[2]! - HOLE.z, 4)
    expect(scaleOf() / far).toBeCloseTo(LAYOUT.void.hole / LAYOUT.blackHole.hole, 6)
    expect(shown('body:sun')).toBe(true)
    const small = ['station', 'satellites', 'craft', 'belts', 'comet']
    for (const name of small) expect(shown(name), name).toBe(false)
    world.place(frame)
    expect(at('body:earth')).toEqual(earth)
    for (const name of small) expect(shown(name), name).toBe(true)
    world.dispose()
  })

  test('eight projects of any scope still fit', () => {
    for (const scope of ['S', 'M', 'L'] as const) {
      const eight = Array.from({ length: 8 }, (_, i) => ({
        ...projects[0]!,
        slug: `p-${i}`,
        scope,
      }))
      const world = buildSystemWorld({ ...lists, projects: eight }, 'high', DATE)
      world.place(frame)
      const { objects, triangles } = count(world.root)
      world.dispose()
      expect(objects).toBeLessThanOrEqual(80)
      expect(triangles).toBeLessThan(140_000)
    }
  })

  test('lower tiers draw less, in place', () => {
    const world = buildSystemWorld(lists, 'high', DATE)
    const high = count(world.root).triangles
    world.setTier('low')
    const low = count(world.root).triangles
    world.dispose()
    expect(low).toBeLessThan(high)
  })
})

describe('names tests can read (contracts/world.md)', () => {
  test('the ship, the bodies, every destination and the comet’s tail', () => {
    const world = buildSystemWorld(lists, 'medium', DATE)
    world.place(frame)
    const names = [
      'ship',
      'comet-tail',
      ...['mercury', 'venus', 'earth', 'moon', 'mars', 'jupiter', 'saturn', 'uranus'].map(
        (id) => `body:${id}`,
      ),
      'body:neptune',
      'body:pluto',
      ...world.destinations.map((d) => `at:${d.id}`),
    ]
    for (const name of names) expect(world.root.getObjectByName(name), name).toBeDefined()
    // The anchors and the bodies agree.
    world.root.updateMatrixWorld(true)
    const place = (name: string) =>
      world.root.getObjectByName(name)!.getWorldPosition(new Vector3())
    expect(place('body:earth').distanceTo(place('at:/contact'))).toBeLessThan(1e-6)
    const first = world.destinations.find((d) => d.kind === 'mission')!
    expect(place('body:moon').distanceTo(place(`at:${first.id}`))).toBeLessThan(1e-6)
    world.dispose()
  })

  test('the comet’s tail points away from the sun (FR-008)', () => {
    const world = buildSystemWorld(lists, 'medium', DATE)
    world.place(frame)
    world.root.updateMatrixWorld(true)
    const tail = world.root.getObjectByName('comet-tail')!
    const along = new Vector3().setFromMatrixColumn(tail.matrixWorld, 0).normalize()
    const out = tail.getWorldPosition(new Vector3()).normalize()
    expect(along.dot(out)).toBeGreaterThan(0.999)
    world.dispose()
  })
})

describe('memory (FR-011)', () => {
  test('everything built is freed', () => {
    const world = buildSystemWorld(lists, 'high', DATE)
    world.place(frame)
    const waiting = new Set<object>()
    const watch = (resource: BufferGeometry | Material) => {
      if (waiting.has(resource)) return
      waiting.add(resource)
      ;(resource as BufferGeometry).addEventListener('dispose', () => waiting.delete(resource))
    }
    const freed = vi.fn()
    let copies = 0
    world.root.traverse((object) => {
      if (!drawn(object)) return
      watch(object.geometry as BufferGeometry)
      watch(object.material as Material)
      if (object instanceof InstancedMesh) {
        copies++
        object.addEventListener('dispose', freed)
      }
    })
    expect(waiting.size).toBeGreaterThan(20)
    world.dispose()
    expect(waiting.size).toBe(0)
    expect(freed).toHaveBeenCalledTimes(copies)
  })
})

describe('pointing at a place (FR-012)', () => {
  const step = { ...frame, dt: 1 }
  const build = () => buildSystemWorld(lists, 'high', DATE)
  /** Where the first satellite is, around Earth. */
  const satellite = (world: ReturnType<typeof build>) => {
    const on = { node: 0, angle: 0 }
    satelliteAngles(0, world.clocks.localDate, on)
    const at = aroundEarth(LAYOUT.satellites, on.node, on.angle, { x: 0, y: 0, z: 0 })
    const { earth } = world.places.bodies
    return { x: at.x + earth.x, y: at.y + earth.y, z: at.z + earth.z }
  }
  const scaleOf = (world: ReturnType<typeof build>, name: string) =>
    world.root.getObjectByName(name)!.scale.x

  test('it grows a little and goes back; its orbit lights while it is pointed at', () => {
    const world = build()
    const lit = world.root.getObjectByName('orbit-lit')!
    world.point('/contact')
    world.place(step)
    expect(scaleOf(world, 'body:earth')).toBeCloseTo(motion.pointing.grow, 3)
    expect(lit.visible).toBe(true)
    world.point(null)
    world.place(step)
    expect(scaleOf(world, 'body:earth')).toBe(1)
    expect(lit.visible).toBe(false)
    world.dispose()
  })

  test('nothing grows under reduced motion; the orbit still lights', () => {
    const world = build()
    world.point('/contact')
    world.place({ ...step, reduced: true })
    expect(scaleOf(world, 'body:earth')).toBe(1)
    expect(world.root.getObjectByName('orbit-lit')!.visible).toBe(true)
    world.dispose()
  })

  test('the lit orbit passes through the place, for everything that moves around something', () => {
    const world = build()
    const lit = world.root.getObjectByName('orbit-lit') as Line
    const moonId = world.destinations.find((d) => d.host === 'moon')?.id
    const ids = [
      ...world.destinations.filter((d) => !['sun', 'probe', 'black-hole'].includes(d.kind)),
      { id: 'pluto', kind: 'body' },
    ]
    for (const { id, kind } of ids) {
      world.point(id)
      world.place(frame)
      expect(lit.visible, id).toBe(true)
      // The satellites share Earth's centre, so look where one of them is.
      const at =
        kind === 'satellites'
          ? satellite(world)
          : [...world.places.placed, ...world.places.scenery].find((d) => d.id === id)!
      const { array } = lit.geometry.getAttribute('position')
      let nearest = Infinity
      for (let i = 0; i < lit.geometry.drawRange.count * 3; i += 3)
        nearest = Math.min(
          nearest,
          Math.hypot(
            array[i]! + lit.position.x - at.x,
            array[i + 1]! + lit.position.y - at.y,
            array[i + 2]! + lit.position.z - at.z,
          ),
        )
      // No farther than a step along the line, which is tiny around Earth.
      const near = kind === 'satellites' || kind === 'station' || id === moonId
      expect(nearest, id).toBeLessThan(near ? 0.1 : 1.5)
    }
    for (const kind of ['sun', 'probe', 'black-hole']) {
      world.point(world.destinations.find((d) => d.kind === kind)!.id)
      expect(lit.visible, kind).toBe(false)
    }
    world.dispose()
  })
})
