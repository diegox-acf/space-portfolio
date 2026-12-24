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
import { buildSystemWorld } from '../../src/universe/system/assemble.ts'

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
