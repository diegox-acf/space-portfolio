import {
  InstancedMesh,
  Matrix4,
  PerspectiveCamera,
  Vector3,
  type BufferGeometry,
  type Object3D,
} from 'three'
import { describe, expect, test } from 'vitest'
import { experiments, extras, projects, roles, stack } from '../../content/index.ts'
import { clearFor, hideInTheWay } from '../../src/universe/logic/aside.ts'
import { ROCK_AROUND, TRAIL_AROUND, trailLength } from '../../src/universe/logic/comet.ts'
import { createLanding, stepLanding } from '../../src/universe/logic/landing.ts'
import { buildSystemWorld, type SystemWorld } from '../../src/universe/system/assemble.ts'
import { BODIES, type BodyId } from '../../src/universe/system/bodies.ts'

// SC-003, D-129: landed on the comet, nothing of the real system stands in front of it, at 100
// moments of the first 20 minutes. Everything that is drawn many times or is small steps aside.
const lists = { projects, experiments, extras, roles, stack }
const linear = (t: number) => t

/** Every ball that is drawn: bodies with their rings, moons, small things and copies. */
function* balls({ root, places, hidden }: SystemWorld) {
  const local = new Matrix4()
  const world = new Matrix4()
  const at = new Vector3()
  const size = new Vector3()
  for (const id of Object.keys(BODIES) as BodyId[]) {
    const { x, y, z } = places.bodies[id]
    const rings = BODIES[id].rings.map(([, outer]) => outer)
    const radius = hidden.has(id) ? 0 : BODIES[id].size * Math.max(1, ...rings)
    yield { name: id, key: id, at: at.set(x, y, z), radius }
  }
  for (const name of ['planets', 'belts', 'craft', 'satellites', 'station']) {
    const thing = root.getObjectByName(name)
    if (!thing) continue
    const found: Object3D[] = []
    thing.traverse((o) => void found.push(o))
    for (const object of found) {
      const geometry = (object as { geometry?: BufferGeometry }).geometry
      if (!geometry || !(object instanceof InstancedMesh || name === 'station')) continue
      geometry.computeBoundingSphere()
      const { radius } = geometry.boundingSphere!
      const copies = object instanceof InstancedMesh ? object.count : 1
      for (let i = 0; i < copies; i++) {
        if (object instanceof InstancedMesh) object.getMatrixAt(i, local)
        else local.identity()
        world.multiplyMatrices(object.matrixWorld, local)
        at.setFromMatrixPosition(world)
        const key = `${name} ${object.id} ${i}`
        yield { name, key, at, radius: radius * size.setFromMatrixScale(world).x }
      }
    }
  }
}

describe.each([
  ['laptop', 1280, 800],
  ['phone', 390, 844],
] as const)('on a %s', (_, width, height) => {
  test.each(['2026-12-27', '2027-03-15'])('nothing covers the comet from %s', (start) => {
    const world = buildSystemWorld(lists, 'high', Date.parse(start))
    const camera = new PerspectiveCamera(50, width / height)
    const comet = world.destinations.find((d) => d.id === '/now')!
    const scene = { places: world.places }
    const view = { aspect: width / height, phone: width < 640, width, height }
    const pose = { px: 0, py: 0, pz: 0, lx: 0, ly: 0, lz: 0 }
    const run = createLanding(comet, scene, null)
    const eye = new Vector3()
    const goal = new Vector3()
    const nearest = new Vector3()
    const stepped = new Set<string>()
    for (let moment = 0; moment < 100; moment++) {
      // Twelve seconds apart, then half a second at 60 frames, so what is in the way has gone.
      for (let f = 0; f <= 30; f++) {
        const dt = f === 0 && moment ? 11.5 : 1 / 60
        world.place({ dt, time: moment * 12, reduced: false, camera })
        const at = world.places.placed.find((d) => d.id === '/now')!
        stepLanding(run, dt, linear, scene, view, false, pose)
        clearFor(world.clear, pose, at)
        world.hidden.clear()
        hideInTheWay(world.clear, world.places.bodies, world.hidden)
      }
      world.root.updateMatrixWorld(true)
      const at = world.places.placed.find((d) => d.id === '/now')!
      const long = trailLength(at.x, at.z)
      const far = Math.hypot(at.x, at.z)
      eye.set(pose.px, pose.py, pose.pz)
      for (const ball of balls(world)) {
        if (ball.radius < 1e-6) {
          stepped.add(ball.key)
          continue
        }
        for (let k = 0; k <= 1; k += 0.1) {
          const s = 1 + (long * k) / far
          goal.set(at.x * s, 0, at.z * s).sub(eye)
          const t = nearest.copy(ball.at).sub(eye).dot(goal) / goal.lengthSq()
          if (t <= 0 || t >= 0.98) continue
          const gap = nearest.addScaledVector(goal, -t).length()
          // As wide as the comet is there, seen from the camera.
          const half = k === 0 ? ROCK_AROUND : TRAIL_AROUND * (1 - k)
          expect(gap, `${ball.key}, moment ${moment}, ${k}`).toBeGreaterThan(ball.radius + half * t)
        }
      }
    }
    // The belt is crossed: the check would mean nothing if no rock had stepped aside.
    expect(stepped.size).toBeGreaterThan(10)
    // Away from the comet everything comes back.
    world.clear.on = false
    world.hidden.clear()
    world.place({ dt: 1, time: 1200, reduced: false, camera })
    world.root.updateMatrixWorld(true)
    for (const ball of balls(world)) expect(ball.radius, ball.key).toBeGreaterThan(0.01)
    world.dispose()
  })
})
