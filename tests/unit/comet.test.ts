import { PerspectiveCamera, Vector3, type Mesh } from 'three'
import { afterEach, describe, expect, test } from 'vitest'
import { experiments, extras, projects, roles, stack } from '../../content/index.ts'
import { trailLength, trailTurn } from '../../src/universe/logic/comet.ts'
import { cometAt } from '../../src/universe/logic/places.ts'
import { TRAIL_BANDS, TRAIL_EDGE } from '../../src/universe/materials/asteroid.ts'
import { buildSystemWorld } from '../../src/universe/system/assemble.ts'
import { LAYOUT } from '../../src/universe/system/layout.ts'

// data-model.md › Comet, contracts/comet.md (feature 007).
const PERIHELION = LAYOUT.comet.perihelionIn * 365.25
const at = (days: number) => {
  const out = { x: 0, z: 0 }
  cometAt(days, out)
  return out
}

describe('the trail along the path (FR-002, FR-003)', () => {
  test('within 1° of straight away from the sun, at 100 moments before and after it (SC-001)', () => {
    for (let i = 0; i < 100; i++) {
      const p = at((i / 99) * PERIHELION * 2)
      const turn = trailTurn(p.x, p.z)
      // Turned around the vertical axis, +X points here.
      const along = { x: Math.cos(turn), z: -Math.sin(turn) }
      const cos = (along.x * p.x + along.z * p.z) / Math.hypot(p.x, p.z)
      expect(cos, `day ${i}`).toBeGreaterThan(Math.cos(Math.PI / 180))
    }
  })

  test('it only grows on the way in, only shrinks on the way out, and never jumps', () => {
    let last = 0
    for (let day = 0; day <= PERIHELION * 2; day++) {
      const p = at(day)
      const long = trailLength(p.x, p.z)
      if (last) {
        if (day < PERIHELION - 1) expect(long).toBeGreaterThanOrEqual(last - 1e-9)
        if (day > PERIHELION + 2) expect(long).toBeLessThanOrEqual(last + 1e-9)
        expect(Math.abs(long - last)).toBeLessThan(0.35)
      }
      last = long
    }
    const near = at(PERIHELION)
    const far = at(0)
    expect(trailLength(near.x, near.z)).toBeCloseTo(9.6, 1)
    expect(trailLength(far.x, far.z)).toBeLessThan(6)
  })
})

describe('the model (contracts/comet.md)', () => {
  const lists = { projects, experiments, extras, roles, stack }
  const camera = new PerspectiveCamera()
  const frame = { dt: 0, time: 0, reduced: false, camera }
  let world: ReturnType<typeof buildSystemWorld> | undefined
  const build = () => (world = buildSystemWorld(lists, 'high', Date.UTC(2026, 11, 27)))
  afterEach(() => {
    world?.dispose()
    world = undefined
  })
  const parts = (w: ReturnType<typeof build>) => {
    const comet = w.root.getObjectByName('comet')!
    const trail = comet.getObjectByName('comet-tail') as Mesh
    const rock = comet.getObjectByName('comet-rock') as Mesh
    return { comet, trail, rock }
  }
  /** The trail's shader values: the only things that move it. */
  const values = ({ trail }: ReturnType<typeof parts>) =>
    Object.fromEntries(
      Object.entries(
        (trail.material as unknown as { uniforms: Record<string, { value: unknown }> }).uniforms,
      )
        .filter(([, u]) => typeof u.value === 'number')
        .map(([name, u]) => [name, u.value]),
    )

  test('three draw calls and under 2,000 triangles', () => {
    let calls = 0
    let triangles = 0
    parts(build()).comet.traverse((object) => {
      const { isMesh, geometry } = object as Mesh
      if (!isMesh) return
      calls++
      triangles += (geometry.index?.count ?? geometry.getAttribute('position').count) / 3
    })
    expect(calls).toBe(3)
    expect(triangles).toBeLessThan(2000)
  })

  test('the rock tumbles once in 32 s and the trail follows one clock', () => {
    const w = build()
    const comet = parts(w)
    w.place(frame)
    const before = comet.rock.rotation.y
    const at0 = values(comet)
    w.place({ ...frame, dt: 8, time: 8 })
    expect(comet.rock.rotation.y - before).toBeCloseTo(Math.PI / 2, 5)
    expect(values(comet)).not.toEqual(at0)
    // Paused: nothing moves, and it goes on from there.
    const held = values(comet)
    w.place({ ...frame, dt: 0, time: 8 })
    expect(values(comet)).toEqual(held)
  })

  test('reduced motion holds rock and trail still from the next frame on', () => {
    const w = build()
    const comet = parts(w)
    w.place({ ...frame, dt: 5, time: 5 })
    w.place({ ...frame, dt: 0.016, time: 5, reduced: true })
    const turn = comet.rock.rotation.toArray()
    const { length: _, ...still } = values(comet)
    w.place({ ...frame, dt: 5, time: 10, reduced: true })
    expect(comet.rock.rotation.toArray()).toEqual(turn)
    const { length: __, ...later } = values(comet)
    expect(later).toEqual(still)
    expect(still.moving).toBe(0)
  })

  test('the trail is round and fixed in space: nothing in it turns toward the camera (D-126)', () => {
    const { trail } = parts(build())
    const position = trail.geometry.getAttribute('position')
    for (let i = 0; i < position.count; i++) {
      expect(Math.hypot(position.getY(i), position.getZ(i))).toBeCloseTo(1, 5)
      expect(position.getX(i)).toBeGreaterThanOrEqual(0)
      expect(position.getX(i)).toBeLessThanOrEqual(1)
    }
    // The shader only sizes those rings: each point stays on its own ray from the axis.
    const { vertexShader } = trail.material as unknown as { vertexShader: string }
    expect(vertexShader).toContain('modelViewMatrix * vec4(x, position.yz * across, 1.0)')
  })

  // SC-002, for the shape the test above holds the mesh to: how far the outline of a round, fixed cone
  // reaches in 36 directions of the picture, in radians, against the turn of the view.
  test('turning around it never moves the outline by more than twice the turn', () => {
    const step = (0.5 * Math.PI) / 180
    for (const long of [3.2, 9.6]) {
      const points: Vector3[] = []
      const [outer] = TRAIL_BANDS
      const half = (outer.half + TRAIL_EDGE) * LAYOUT.comet.rock
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2
        points.push(new Vector3(0, Math.cos(a) * half, Math.sin(a) * half))
      }
      points.push(new Vector3(long, 0, 0))
      const eye = new PerspectiveCamera(50, 1, 0.1, 100)
      const seen = new Vector3()
      for (const height of [0, 0.2, 0.42, 0.8, 1.2]) {
        let last: number[] | null = null
        for (let a = 0; a < Math.PI * 2; a += step) {
          const d = long + 6
          eye.position.set(
            Math.cos(a) * Math.cos(height) * d,
            Math.sin(height) * d,
            Math.sin(a) * Math.cos(height) * d,
          )
          eye.lookAt(0, 0, 0)
          eye.updateMatrixWorld()
          const reach = new Array<number>(36).fill(-Infinity)
          for (const point of points) {
            seen.copy(point).applyMatrix4(eye.matrixWorldInverse)
            const x = seen.x / -seen.z
            const y = seen.y / -seen.z
            for (let k = 0; k < 36; k++) {
              const b = (k / 36) * Math.PI * 2
              reach[k] = Math.max(reach[k]!, x * Math.cos(b) + y * Math.sin(b))
            }
          }
          if (last)
            for (let k = 0; k < 36; k++)
              expect(Math.abs(reach[k]! - last[k]!)).toBeLessThan(2 * step)
          last = reach
        }
      }
    }
  })
})
